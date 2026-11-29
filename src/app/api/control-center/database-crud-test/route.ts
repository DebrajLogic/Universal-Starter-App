// ============================================================================
// APPWRITE TABLESDB CRUD SELF-TEST
// Location: src/app/api/control-center/database-crud-test/route.ts
// Purpose: Creates a temporary table, tests row CRUD, then removes the table.
// Safety: Development-only and same-origin only. Never touches app data.
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { db_appwrite } from '@/DB/db/db_services/db_appwrite';
import type { BaseRecord } from '@/DB/db/db_contract';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ============================================================================
// 1. ERROR DETAILS
// Return useful Appwrite diagnostics without exposing credentials.
// ============================================================================

function getErrorDetails(error: unknown) {
  const value = error as { message?: unknown; code?: unknown; type?: unknown };
  const message =
    typeof value?.message === 'string'
      ? value.message
      : error instanceof Error
        ? error.message
        : 'Unknown Appwrite error.';

  return {
    code:
      typeof value?.code === 'number' || typeof value?.code === 'string'
        ? value.code
        : null,
    type: typeof value?.type === 'string' ? value.type : null,
    message,
  };
}

interface CrudTestRow extends BaseRecord {
  probe: string;
  phase: string;
}

function failedStep(step: string, error: unknown) {
  return {
    step,
    status: 'failed',
    error: getErrorDetails(error),
  };
}

// ============================================================================
// 2. SAFE TEST GATE
// This destructive diagnostic is intentionally unavailable in production.
// The browser must call it from this same app origin.
// ============================================================================

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { ok: false, error: 'CRUD diagnostics are available only in development.' },
      { status: 404 }
    );
  }

  const origin = request.headers.get('origin');
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json(
        { ok: false, error: 'This diagnostic accepts same-origin requests only.' },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  // ========================================================================
  // 3. APPWRITE CONNECTION
  // ========================================================================

  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;
  const databaseId = process.env.APPWRITE_DATABASE_ID;

  const missing = [
    !endpoint ? 'APPWRITE_ENDPOINT' : null,
    !projectId ? 'APPWRITE_PROJECT_ID' : null,
    !apiKey ? 'APPWRITE_API_KEY' : null,
    !databaseId ? 'APPWRITE_DATABASE_ID' : null,
  ].filter(Boolean);

  if (missing.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        stage: 'configuration',
        error: `Missing environment variable(s): ${missing.join(', ')}`,
      },
      { status: 503 }
    );
  }

  const { Client, ID, TablesDB } = await import('node-appwrite');
  const client = new Client()
    .setEndpoint(endpoint!)
    .setProject(projectId!)
    .setKey(apiKey!);
  const tablesDB = new TablesDB(client);

  // A fresh ID means this run can only delete the table it created.
  const tableId = ID.unique();
  const steps: Array<Record<string, unknown>> = [];
  let tableCreated = false;
  let failedAt: string | null = null;

  // ========================================================================
  // 4. CREATE TEMPORARY TABLE AND ITS OWN COLUMNS
  // node-appwrite 21.1.0 supports creating columns with the table.
  // ========================================================================

  try {
    await tablesDB.createTable({
      databaseId: databaseId!,
      tableId,
      name: 'Temporary CRUD connection test',
      columns: [
        { key: 'probe', type: 'varchar', size: 255, required: true },
        { key: 'phase', type: 'varchar', size: 64, required: true },
      ],
    });
    tableCreated = true;
    steps.push({ step: 'create_temporary_table', status: 'passed' });
  } catch (error) {
    failedAt = 'create_temporary_table';
    steps.push(failedStep(failedAt, error));
  }

  // ========================================================================
  // 5. TEST THE REAL SHARED APPWRITE ADAPTER
  // This is important: row operations must pass through DbContract, not bypass it.
  // ========================================================================

  if (tableCreated) {
    let createdRow: CrudTestRow | null = null;

    try {
      createdRow = await db_appwrite.insert<CrudTestRow>(tableId, {
        probe: 'universal-starter-app-crud-test',
        phase: 'created',
      });
      steps.push({ step: 'create_row_through_adapter', status: 'passed' });
    } catch (error) {
      failedAt = 'create_row_through_adapter';
      steps.push(failedStep(failedAt, error));
    }

    if (!failedAt && createdRow) {
      try {
        const row = await db_appwrite.getById<CrudTestRow>(tableId, createdRow.id);
        if (!row || row.probe !== 'universal-starter-app-crud-test' || row.phase !== 'created') {
          throw new Error('The adapter did not return the row with the saved values.');
        }
        steps.push({ step: 'read_row_through_adapter', status: 'passed' });
      } catch (error) {
        failedAt = 'read_row_through_adapter';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        await db_appwrite.update(tableId, createdRow.id, { phase: 'updated' });
        steps.push({ step: 'update_row_through_adapter', status: 'passed' });
      } catch (error) {
        failedAt = 'update_row_through_adapter';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        const row = await db_appwrite.getById<typeof createdRow>(tableId, createdRow.id);
        if (!row || row.phase !== 'updated') {
          throw new Error('The adapter did not save the updated value.');
        }
        steps.push({ step: 'verify_update_through_adapter', status: 'passed' });
      } catch (error) {
        failedAt = 'verify_update_through_adapter';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        await db_appwrite.remove(tableId, createdRow.id);
        steps.push({ step: 'delete_row_through_adapter', status: 'passed' });
      } catch (error) {
        failedAt = 'delete_row_through_adapter';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt && createdRow) {
      try {
        const row = await db_appwrite.getById<typeof createdRow>(tableId, createdRow.id);
        if (row !== null) {
          throw new Error('The adapter still returns the row after deletion.');
        }
        steps.push({ step: 'verify_row_deleted_through_adapter', status: 'passed' });
      } catch (error) {
        failedAt = 'verify_row_deleted_through_adapter';
        steps.push(failedStep(failedAt, error));
      }
    }
  }

  // ========================================================================
  // 6. ALWAYS REMOVE THE TEMPORARY TABLE
  // Even after a failed row operation, deleting this table removes test data.
  // ========================================================================

  try {
    await tablesDB.deleteTable({ databaseId: databaseId!, tableId });
    steps.push({ step: 'cleanup_temporary_table', status: 'passed' });
  } catch (error) {
    const details = getErrorDetails(error);
    if (details.code === 404) {
      steps.push({
        step: 'cleanup_temporary_table',
        status: 'passed',
        note: 'The temporary table does not exist; nothing was left behind.',
      });
    } else {
      if (!failedAt) failedAt = 'cleanup_temporary_table';
      steps.push(failedStep('cleanup_temporary_table', error));
    }
  }

  const ok = failedAt === null;
  return NextResponse.json(
    {
      ok,
      provider: 'appwrite',
      test: 'tablesdb_crud',
      status: ok ? 'passed' : 'failed',
      failedAt,
      steps,
      cleanup: steps.some((step) => step.step === 'cleanup_temporary_table' && step.status === 'passed')
        ? 'temporary table removed or confirmed absent'
        : 'temporary table cleanup failed; check the cleanup error above',
    },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
