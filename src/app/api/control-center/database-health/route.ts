// ============================================================================
// DATABASE CONNECTION DIAGNOSTICS
// Location: src/app/api/control-center/database-health/route.ts
// Purpose: Tests provider access and returns the real server-side error.
// This route never writes, updates, or deletes data.
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';

// ============================================================================
// 1. ERROR DETAILS
// Keep Appwrite's useful error code and type so the Control Center can show
// exactly what failed, without exposing API keys or environment values.
// ============================================================================

function getErrorDetails(error: unknown) {
  const value = error as {
    message?: unknown;
    code?: unknown;
    type?: unknown;
  };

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
    display: [
      code !== null ? `HTTP ${code}` : null,
      type,
      message,
    ]
      .filter(Boolean)
      .join(' — '),
  };
}

// ============================================================================
// 2. CONNECTION CHECK
// Appwrite is checked in two steps:
// - Database lookup: proves the project, API key, and database access work.
// - Collection lookup: proves the collection exists and documents.read works.
// ============================================================================

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get('provider');

  try {
    if (provider === 'mongodb') {
      const { db_mongodb } = await import('@/DB/db/db_services/db_mongodb');
      await db_mongodb.getAll('usa_health_check');
    } else if (provider === 'firebase') {
      const { db_firebase } = await import('@/DB/db/db_services/db_firebase');
      await db_firebase.getAll('usa_health_check');
    } else if (provider === 'supabase') {
      const { checkSupabaseConnection } = await import('@/DB/db/db_services/db_supabase');
      await checkSupabaseConnection();
    } else if (provider === 'appwrite') {
      const { Client, Databases } = await import('node-appwrite');

      const endpoint = process.env.APPWRITE_ENDPOINT;
      const projectId = process.env.APPWRITE_PROJECT_ID;
      const apiKey = process.env.APPWRITE_API_KEY;
      const databaseId = process.env.APPWRITE_DATABASE_ID;
      const collectionId = '6b0bb6b4000c4b52e947';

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

      const databases = new Databases(client);

      // STEP A: Check that Appwrite can find and read the database.
      try {
        await databases.get({ databaseId: databaseId! });
      } catch (error) {
        const details = getErrorDetails(error);
        return NextResponse.json(
          {
            ok: false,
            provider,
            stage: 'database',
            error: details.display,
            details: { code: details.code, type: details.type, message: details.message },
            hint: 'Check the Project ID, Database ID, and API key scope: databases.read.',
          },
          { status: 503 }
        );
      }

      // STEP B: Check that the collection exists and can be read.
      try {
        await databases.listDocuments({
          databaseId: databaseId!,
          collectionId,
          queries: [],
        });
      } catch (error) {
        const details = getErrorDetails(error);
        return NextResponse.json(
          {
            ok: false,
            provider,
            stage: 'collection',
            error: details.display,
            details: { code: details.code, type: details.type, message: details.message },
            hint: 'Check the Collection ID and API key scope: documents.read.',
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
          database: 'passed',
          collectionRead: 'passed',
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
