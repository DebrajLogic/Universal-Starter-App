// ============================================================================
// SERVER DATABASE SWITCH
// Location: src/DB/db/db_server_switch.ts
// Purpose: Selects the server-side database provider.
// This file must only be imported by server code.
// ============================================================================

import "server-only";

import { DB_SWITCHES } from "@/DB/config/db_switches";
import type { DbContract } from "./db_contract";
import { db_appwrite } from "./db_services/db_appwrite";

// ============================================================================
// ACTIVE SERVER DATABASE
// Add new server providers here when their adapters implement DbContract.
// ============================================================================

function getActiveServerDb(): DbContract {
  if (DB_SWITCHES.server.appwrite) {
    return db_appwrite;
  }

  throw new Error(
    "No server database is enabled in src/DB/config/db_switches.ts."
  );
}

// ============================================================================
// PUBLIC SERVER DATABASE INSTANCE
// ============================================================================

export const db = getActiveServerDb();
