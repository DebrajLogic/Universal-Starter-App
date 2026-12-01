// ============================================================================
// DATABASE MIGRATION PROGRESS STREAM
// Purpose: Streams real migration steps to the Control Center monitor.
// ============================================================================

import type { NextRequest } from "next/server";
import {
  runManagedDatabaseOperation,
  type ManagedMigrationMode,
  type ManagedMigrationScope,
} from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/data-migration/actions/database-migration.actions";
import type {
  DatabaseAdapterKey,
} from "@/MainApp/adapters/db";

// ============================================================================
// 1. REQUEST VALIDATION
// ============================================================================

type MigrationRequest = {
  sourceKey?: DatabaseAdapterKey;
  targetKeys?: DatabaseAdapterKey[];
  mode?: ManagedMigrationMode;
  scope?: ManagedMigrationScope;
  switchActive?: boolean;
};

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

// ============================================================================
// 2. STREAM MIGRATION EVENTS
// ============================================================================

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");

  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return jsonError("This action accepts same-origin requests only.", 403);
    }
  } catch {
    return jsonError("Invalid request origin.", 403);
  }

  let body: MigrationRequest;

  try {
    body = await request.json() as MigrationRequest;
  } catch {
    return jsonError("Send a valid migration request.", 400);
  }

  if (
    !body.sourceKey ||
    !body.mode ||
    !body.scope ||
    !Array.isArray(body.targetKeys)
  ) {
    return jsonError("The migration request is incomplete.", 400);
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let streamOpen = true;

      // A closed browser connection must not stop the database operation.
      const send = (event: Record<string, unknown>) => {
        if (!streamOpen) return;

        try {
          const line = JSON.stringify(event) + "\n";
          controller.enqueue(encoder.encode(line));
        } catch {
          streamOpen = false;
        }
      };

      try {
        send({ type: "started" });

        const result = await runManagedDatabaseOperation({
          sourceKey: body.sourceKey!,
          targetKeys: body.targetKeys!,
          mode: body.mode!,
          scope: body.scope!,
          switchActive: body.switchActive,
          onProgress: (progress) => {
            send({ type: "progress", progress });
          },
        });

        send({ type: "result", result });
      } catch (error) {
        send({
          type: "error",
          error: error instanceof Error
            ? error.message
            : "Database operation failed.",
        });
      } finally {
        if (streamOpen) {
          try {
            controller.close();
          } catch {
            streamOpen = false;
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
