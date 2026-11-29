// ============================================================================
// MAINAPP PROVIDER SWITCHBOARD
// Location: src/MainApp/config/providers.ts
// Change the active server database provider in one place.
// ============================================================================

export const MAINAPP_PROVIDERS = {
  database: "local-json", // "local-json" | "appwrite"
  auth: "local-json",     // "local-json"
} as const;
