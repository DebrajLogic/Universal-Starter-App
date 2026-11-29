// ============================================================================
// MAINAPP SERVER API
// Location: src/MainApp/server.ts
// Purpose: Stable server-only entry point for mini-app queries and actions.
// Import: import { db } from "@/MainApp/server";
// Mini-apps use this API without knowing whether Appwrite, a file database,
// or another provider handles the request.
// ============================================================================

import "server-only";

// ============================================================================
// SHARED SERVER DATABASE
// Provider selection stays inside MainApp and the DB layer.
// ============================================================================

export { db } from "@/DB/server";
export type { BaseRecord, DbContract } from "@/DB/server";
