// ============================================================================
// APPWRITE TABLESDB CRUD SELF-TEST
// Location: src/app/api/control-center/database-crud-test/route.ts
// Purpose: Creates a temporary table, tests row CRUD, then removes the table.
// Safety: Development-only and same-origin only. Never touches app data.
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';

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
  const rowId = ID.unique();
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
  // 5. CREATE, READ, UPDATE, READ AGAIN, AND DELETE A TEST ROW
  // ========================================================================

  if (tableCreated) {
    try {
      await tablesDB.createRow({
        databaseId: databaseId!,
        tableId,
        rowId,
        data: {
          probe: 'universal-starter-app-crud-test',
          phase: 'created',
        },
      });
      steps.push({ step: 'create_row', status: 'passed' });
    } catch (error) {
      failedAt = 'create_row';
      steps.push(failedStep(failedAt, error));
    }

    if (!failedAt) {
      try {
        const row = await tablesDB.getRow({ databaseId: databaseId!, tableId, rowId });
        const values = row as unknown as { probe?: string; phase?: string };
        if (values.probe !== 'universal-starter-app-crud-test' || values.phase !== 'created') {
          throw new Error('The row was returned, but its saved values did not match.');
        }
        steps.push({ step: 'read_row', status: 'passed' });
      } catch (error) {
        failedAt = 'read_row';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt) {
      try {
        await tablesDB.updateRow({
          databaseId: databaseId!,
          tableId,
          rowId,
          data: { phase: 'updated' },
        });
        steps.push({ step: 'update_row', status: 'passed' });
      } catch (error) {
        failedAt = 'update_row';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt) {
      try {
        const row = await tablesDB.getRow({ databaseId: databaseId!, tableId, rowId });
        const values = row as unknown as { phase?: string };
        if (values.phase !== 'updated') {
          throw new Error('The row update was not saved.');
        }
        steps.push({ step: 'verify_update', status: 'passed' });
      } catch (error) {
        failedAt = 'verify_update';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt) {
      try {
        await tablesDB.deleteRow({ databaseId: databaseId!, tableId, rowId });
        steps.push({ step: 'delete_row', status: 'passed' });
      } catch (error) {
        failedAt = 'delete_row';
        steps.push(failedStep(failedAt, error));
      }
    }

    if (!failedAt) {
      try {
        await tablesDB.getRow({ databaseId: databaseId!, tableId, rowId });
        throw new Error('The row still exists after the delete request.');
      } catch (error) {
        if ((error as { code?: number })?.code === 404) {
          steps.push({ step: 'verify_row_deleted', status: 'passed' });
        } else {
          failedAt = 'verify_row_deleted';
          steps.push(failedStep(failedAt, error));
        }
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
