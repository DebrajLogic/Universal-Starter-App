// ============================================================================
// DATABASE CONNECTION DIAGNOSTICS
// Location: src/app/api/control-center/database-health/route.ts
// Purpose: Tests Appwrite TablesDB and returns the real server-side error.
// This route never writes, updates, or deletes data.
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { localJsonAuth } from '@/MainApp/data/local-auth';

// ============================================================================
// 1. ERROR DETAILS
// Return Appwrite's code, type, and message without exposing credentials.
// ============================================================================

function getErrorDetails(error: unknown) {
  const value = error as { message?: unknown; code?: unknown; type?: unknown };
  const message =
    typeof value?.message === 'string'
      ? value.message
      : error instanceof Error
        ? error.message
        : 'Unknown database connection error.';
  const code =
    typeof value?.code === 'number' || typeof value?.code === 'string'
      ? value.code
      : null;
  const type = typeof value?.type === 'string' ? value.type : null;

  return {
    message,
    code,
    type,
    display: [code !== null ? `HTTP ${code}` : null, type, message]
      .filter(Boolean)
      .join(' — '),
  };
}

// ============================================================================
// 2. CONNECTION CHECK
// Appwrite TablesDB uses database -> table -> row.
// The database and table are checked separately to pinpoint failures.
// ============================================================================

export async function GET(request: NextRequest) {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== 'super_admin') {
    return NextResponse.json({ ok: false, error: 'Super Admin access required.' }, { status: 403 });
  }
  const provider = request.nextUrl.searchParams.get('provider');

  try {
    if (provider === 'local-json') {
      const { localJsonDb } = await import('@/MainApp/data/local-db');
      await localJsonDb.getAll('diagnostics');
    } else if (provider === 'mongodb') {
      const { db_mongodb } = await import('@/DB/db/db_services/db_mongodb');
      await db_mongodb.getAll('usa_health_check');
    } else if (provider === 'firebase') {
      const { db_firebase } = await import('@/DB/db/db_services/db_firebase');
      await db_firebase.getAll('usa_health_check');
    } else if (provider === 'supabase') {
      const { checkSupabaseConnection } = await import('@/DB/db/db_services/db_supabase');
      await checkSupabaseConnection();
    } else if (provider === 'appwrite') {
      const { Client, TablesDB } = await import('node-appwrite');

      const endpoint = process.env.APPWRITE_ENDPOINT;
      const projectId = process.env.APPWRITE_PROJECT_ID;
      const apiKey = process.env.APPWRITE_API_KEY;
      const databaseId = process.env.APPWRITE_DATABASE_ID;
      const tableId = 'content';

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
            provider,
            stage: 'configuration',
            error: `Missing environment variable(s): ${missing.join(', ')}`,
          },
          { status: 503 }
        );
      }

      const client = new Client()
        .setEndpoint(endpoint!)
        .setProject(projectId!)
        .setKey(apiKey!);
      const tablesDB = new TablesDB(client);

      // STEP A: Check the TablesDB database itself.
      try {
        await tablesDB.get({ databaseId: databaseId! });
      } catch (error) {
        const details = getErrorDetails(error);
        return NextResponse.json(
          {
            ok: false,
            provider,
            stage: 'database',
            error: details.display,
            details: { code: details.code, type: details.type, message: details.message },
            hint: 'Check that APPWRITE_DATABASE_ID is the ID of your existing TablesDB database (not a table ID), and that the API key has database-read permission.',
          },
          { status: 503 }
        );
      }

      // STEP B: Check the table and read permission without loading all its rows.
      try {
        await tablesDB.listRows({ databaseId: databaseId!, tableId, queries: [], total: false });
      } catch (error) {
        const details = getErrorDetails(error);
        return NextResponse.json(
          {
            ok: false,
            provider,
            stage: 'table',
            error: details.display,
            details: { code: details.code, type: details.type, message: details.message },
            hint: 'Check that a table named "content" exists in this Appwrite database and that the API key has the required row-read scope.',
          },
          { status: 503 }
        );
      }

      return NextResponse.json({
        ok: true,
        provider,
        stage: 'complete',
        status: 'connected',
        checks: {
          projectCredentials: 'passed',
          tablesDatabase: 'passed',
          tableRead: 'passed',
        },
      });
    } else {
      return NextResponse.json(
        { ok: false, error: 'Unknown or unsupported provider.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, provider, status: 'connected' });
  } catch (error) {
    const details = getErrorDetails(error);
    return NextResponse.json(
      {
        ok: false,
        provider,
        stage: 'provider',
        error: details.display,
        details: { code: details.code, type: details.type, message: details.message },
      },
      { status: 503 }
    );
  }
}
