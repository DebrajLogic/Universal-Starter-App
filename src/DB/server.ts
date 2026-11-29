// ============================================================================
// SERVER DATABASE ENTRY POINT
// All server consumers use MainApp's runtime-selected provider facade.
// ============================================================================
import "server-only";

export { db } from "@/MainApp/server";
export type { BaseRecord, DbContract } from "./db/db_contract";
