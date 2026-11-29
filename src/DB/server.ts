// ============================================================================
// SERVER DATABASE ENTRY POINT
// Location: src/DB/server.ts
// Purpose: Stable server-only database API for Server Components, queries,
// and Server Actions. Mini-apps import this facade, not Appwrite directly.
// Import: import { db } from "@/DB/server";
// ============================================================================

import "server-only";

export { db } from "./db/db_server_switch";
export type { BaseRecord, DbContract } from "./db/db_contract";
