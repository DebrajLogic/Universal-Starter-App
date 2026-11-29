// ============================================================================
// DATABASE PROVIDER SWITCHES
// Keep browser storage and server storage in separate lanes.
//
// CLIENT: Used by browser-side features that still need LocalStorage.
// SERVER: Used by server queries and server actions. Appwrite runs here.
// A mini-app imports the stable facade, never a provider adapter.
// ============================================================================

export const DB_SWITCHES = {
  // --------------------------------------------------------------------------
  // CLIENT DATABASE
  // Browser-only provider. Do not put the Appwrite Node SDK in this lane.
  // --------------------------------------------------------------------------
  client: {
    localstorage: true,
  },

  // --------------------------------------------------------------------------
  // SERVER DATABASE
  // Appwrite is active. The file provider remains available for local testing.
  // --------------------------------------------------------------------------
  server: {
    appwrite: true,
    file: false,
    supabase: false,
    firebase: false,
    mongodb: false,
  },
} as const;
