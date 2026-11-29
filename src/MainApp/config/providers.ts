// ============================================================================
// MAINAPP PROVIDER SWITCHBOARD
// Location: src/MainApp/config/providers.ts
// Change the active server database provider in one place.
// ============================================================================

export type MainAppDatabaseProvider = "local-json" | "appwrite" | "mongodb";

export const MAINAPP_PROVIDERS: {
  database: MainAppDatabaseProvider;
  auth: "local-json";
} = {
  database: "local-json", // Change to "appwrite" to use node-appwrite TablesDB.
  auth: "local-json",
};
