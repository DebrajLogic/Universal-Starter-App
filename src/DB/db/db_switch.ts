// ============================================================================
// CLIENT DATABASE SWITCH
// Location: src/DB/db/db_switch.ts
// Purpose: Selects the browser-safe database provider.
// Appwrite is intentionally not imported here because its Node SDK is
// server-only. Server queries/actions use @/DB/server instead.
// ============================================================================

import { DB_SWITCHES } from "@/DB/config/db_switches";
import type { DbContract } from "./db_contract";
import { db_localstorage } from "./db_services/db_localstorage";

// ============================================================================
// ACTIVE CLIENT DATABASE
// ============================================================================

function getActiveClientDb(): DbContract {
  if (DB_SWITCHES.client.localstorage) {
    return db_localstorage;
  }

  throw new Error(
    "No client database is enabled in src/DB/config/db_switches.ts."
  );
}

// ============================================================================
// PUBLIC CLIENT DATABASE INSTANCE
// ============================================================================

export const db = getActiveClientDb();
