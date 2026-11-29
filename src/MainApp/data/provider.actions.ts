"use server";

import { localJsonAuth } from "./local-auth";
import { providerSettings, type ActiveProviderSettings } from "./provider-settings";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";

async function requireAdmin() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Only a MainApp admin can change provider settings.");
}

export async function getActiveProviderSettings(): Promise<ActiveProviderSettings> {
  return providerSettings.get();
}

export async function selectMainAppDatabase(database: ActiveProviderSettings["database"]) {
  await requireAdmin();
  if (database !== "local-json" && database !== "appwrite") throw new Error("This database provider is not supported.");

  if (database === "local-json") {
    const { localJsonDb } = await import("./local-db");
    await localJsonDb.getAll("diagnostics");
  } else {
    // Verify the shared Appwrite connection using the standard content table.
    // Table IDs come from MainApp collection names, not environment variables.
    await db_appwrite.getAll("content");
  }

  return providerSettings.setDatabase(database);
}

export async function selectMainAppAuth(auth: ActiveProviderSettings["auth"]) {
  await requireAdmin();
  if (auth !== "local_session") throw new Error("OAuth is not configured yet. Local Auth remains the only supported auth provider.");
  return providerSettings.get();
}
