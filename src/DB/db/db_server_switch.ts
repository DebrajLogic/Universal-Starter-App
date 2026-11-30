// ============================================================================
// SERVER DATABASE SWITCH
// All server-side database calls use MainApp's shared tracked adapter.
// Provider selection and usage tracking live in one place.
// ============================================================================

import "server-only";

export { db } from "@/MainApp/server";
export type { BaseRecord, DbContract } from "./db_contract";
