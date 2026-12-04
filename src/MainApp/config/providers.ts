// ============================================================================
// MAINAPP PROVIDER SWITCHBOARD
// Choose the active shared providers in one place.
// ============================================================================

export type MainAppDatabaseProvider = "local-json" | "appwrite" | "mongodb";
export type MainAppStorageProvider = "local-json";

export const MAINAPP_PROVIDERS: {
  database: MainAppDatabaseProvider;
  storage: MainAppStorageProvider;
  auth: "local-json";
} = {
  database: "local-json", // Change this when selecting a database provider.
  storage: "local-json", // File bytes are stored in local JSON files for now.
  auth: "local-json",
};
