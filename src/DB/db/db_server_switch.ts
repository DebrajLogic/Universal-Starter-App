// ============================================================================
// SERVER DATABASE SWITCH
// Location: src/DB/db/db_server_switch.ts
// Purpose: Selects the active server-side database provider.
// This file must only be imported by server code.
// ============================================================================

import "server-only";

import { DB_SWITCHES } from "@/DB/config/db_switches";
import type { DbContract } from "./db_contract";
import { db_appwrite } from "./db_services/db_appwrite";
import { db_file } from "./server/db_file";

// ============================================================================
// ACTIVE SERVER DATABASE
// Appwrite is the active provider. The file adapter stays available for local
// development if we switch the server.file setting on later.
// ============================================================================

function getActiveServerDb(): DbContract {
  if (DB_SWITCHES.server.appwrite) {
    return db_appwrite;
  }

  if (DB_SWITCHES.server.file) {
    return db_file;
  }

  throw new Error(
    "No server database is enabled in src/DB/config/db_switches.ts."
  );
}

// ============================================================================
// PUBLIC SERVER DATABASE INSTANCE
// ============================================================================

export const db = getActiveServerDb();
