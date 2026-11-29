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
  // Server-only provider. The Appwrite API key stays on the server.
  // --------------------------------------------------------------------------
  server: {
    appwrite: true,
    supabase: false,
    firebase: false,
    mongodb: false,
  },
} as const;
