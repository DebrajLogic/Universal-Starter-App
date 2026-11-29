// ============================================================================
// MAINAPP DATABASE CRUD SELF-TEST
// Development-only diagnostic. Tests a selected provider without switching
// the provider used by the rest of the application.
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { ID, Client, TablesDB } from "node-appwrite";
import { localJsonDb } from "@/MainApp/data/local-db";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";
import type { BaseRecord, DbContract } from "@/DB/db/db_contract";

interface TestRecord extends BaseRecord {
  probe: string;
  phase: string;
}

function errorDetails(error: unknown) {
  const value = error as { message?: unknown; code?: unknown; type?: unknown };
  return {
    code: typeof value?.code === "number" || typeof value?.code === "string" ? value.code : null,
    type: typeof value?.type === "string" ? value.type : null,
    message: typeof value?.message === "string"
      ? value.message
      : error instanceof Error ? error.message : "Unknown database error.",
  };
}

function failedStep(step: string, error: unknown) {
  return { step, status: "failed", error: errorDetails(error) };
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ ok: false, error: "Database diagnostics are available only in development." }, { status: 404 });
  }

  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json({ ok: false, error: "This diagnostic accepts same-origin requests only." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }

  const user = await localJsonAuth.getCurrentUser().catch(() => null);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Only a MainApp admin can run database diagnostics." }, { status: 403 });
  }

  let provider: "local-json" | "appwrite";
  let probe: string;
  try {
    const body = (await request.json()) as { provider?: unknown; probe?: unknown };
    provider = body.provider === "appwrite" ? "appwrite" : body.provider === "local-json" ? "local-json" : "local-json";
    probe = typeof body.probe === "string" ? body.probe.trim() : "";
    if (body.provider !== "local-json" && body.provider !== "appwrite") {
      return NextResponse.json({ ok: false, error: "Choose Local JSON or Appwrite." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ ok: false, error: "Send a valid JSON request." }, { status: 400 });
  }

  if (!probe || probe.length > 120) {
    return NextResponse.json({ ok: false, error: "Test value must contain between 1 and 120 characters." }, { status: 400 });
  }

  const steps: Array<Record<string, unknown>> = [];
  let failedAt: string | null = null;
  let createdRow: TestRecord | null = null;
  let tableId = "diagnostics";
  let tablesDB: TablesDB | null = null;
  let tableMayExist = false;
  const adapter: DbContract = provider === "local-json"
    ? localJsonDb as unknown as DbContract
    : db_appwrite;

  if (provider === "appwrite") {
    const endpoint = process.env.APPWRITE_ENDPOINT;
    const projectId = process.env.APPWRITE_PROJECT_ID;
    const apiKey = process.env.APPWRITE_API_KEY;
    const databaseId = process.env.APPWRITE_DATABASE_ID;
    const missing = [
      !endpoint ? "APPWRITE_ENDPOINT" : null,
      !projectId ? "APPWRITE_PROJECT_ID" : null,
      !apiKey ? "APPWRITE_API_KEY" : null,
      !databaseId ? "APPWRITE_DATABASE_ID" : null,
    ].filter(Boolean);
    if (missing.length) {
      return NextResponse.json({ ok: false, error: "Missing environment variable(s): " + missing.join(", ") }, { status: 503 });
    }

    const client = new Client().setEndpoint(endpoint!).setProject(projectId!).setKey(apiKey!);
    tablesDB = new TablesDB(client);
    tableId = ID.unique();
  }

  try {
    try {
      if (provider === "appwrite") tableMayExist = true;
      createdRow = await adapter.insert<Omit<TestRecord, "id">>(tableId, { probe, phase: "created" });
      steps.push({ step: "create_test_record", status: "passed" });
    } catch (error) {
      failedAt = "create_test_record";
      steps.push(failedStep(failedAt, error));
    }

    if (!failedAt && createdRow) {
      try {
        const row = await adapter.getById<TestRecord>(tableId, createdRow.id);
        if (!row || row.probe !== probe || row.phase !== "created") throw new Error("Saved record did not match the input.");
        steps.push({ step: "read_test_record", status: "passed" });
      } catch (error) {
        failedAt = "read_test_record";
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        await adapter.update(tableId, createdRow.id, { phase: "updated" });
        steps.push({ step: "update_test_record", status: "passed" });
      } catch (error) {
        failedAt = "update_test_record";
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        const row = await adapter.getById<TestRecord>(tableId, createdRow.id);
        if (!row || row.phase !== "updated") throw new Error("Updated value could not be read back.");
        steps.push({ step: "verify_updated_record", status: "passed" });
      } catch (error) {
        failedAt = "verify_updated_record";
        steps.push(failedStep(failedAt, error));
      }
    }

    if (createdRow) {
      try {
        await adapter.remove(tableId, createdRow.id);
        const row = await adapter.getById<TestRecord>(tableId, createdRow.id);
        if (row) throw new Error("Record still exists after deletion.");
        steps.push({ step: "delete_test_record", status: "passed" });
      } catch (error) {
        if (!failedAt) failedAt = "delete_test_record";
        steps.push(failedStep("delete_test_record", error));
      }
    }
  } finally {
    if (provider === "appwrite" && tablesDB && tableMayExist) {
      try {
        await tablesDB.deleteTable({ databaseId: process.env.APPWRITE_DATABASE_ID!, tableId });
        steps.push({ step: "remove_temporary_table", status: "passed" });
      } catch (error) {
        const details = errorDetails(error);
        if (details.code === 404) {
          steps.push({ step: "remove_temporary_table", status: "passed", note: "Temporary table was already absent." });
        } else {
          if (!failedAt) failedAt = "remove_temporary_table";
          steps.push(failedStep("remove_temporary_table", error));
        }
      }
    }
  }

  const ok = failedAt === null;
  return NextResponse.json({
    ok,
    provider,
    input: probe,
    failedAt,
    steps,
    cleanup: provider === "appwrite"
      ? "Temporary table removed after the test."
      : "Test record removed; diagnostics collection remains empty.",
  }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
