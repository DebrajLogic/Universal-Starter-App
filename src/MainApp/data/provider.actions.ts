"use server";
import { localJsonAuth } from "./local-auth";
import { providerSettings, type ActiveProviderSettings } from "./provider-settings";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";
type ActionError = { ok: false; error: string };
function toActionError(error: unknown, fallback: string): ActionError {
  const message = error instanceof Error ? error.message : fallback;
  console.error("[MainApp] Provider action failed:", error);
  return { ok: false, error: message || fallback };
}
async function requireAdmin() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Only a MainApp admin can change provider settings.");
}
export async function getActiveProviderSettings(): Promise<ActiveProviderSettings | ActionError> {
  try { return await providerSettings.get(); }
  catch (error) { return toActionError(error, "Could not load provider settings."); }
}
export async function selectMainAppDatabase(database: ActiveProviderSettings["database"]) {
  try {
    await requireAdmin();
    if (database !== "local-json" && database !== "appwrite") throw new Error("This database provider is not supported.");
    if (database === "local-json") {
      const { localJsonDb } = await import("./local-db");
      await localJsonDb.getAll("diagnostics");
    } else {
      await db_appwrite.getAll("content");
    }
    return await providerSettings.setDatabase(database);
  } catch (error) { return toActionError(error, "Could not change the database provider."); }
}
export async function selectMainAppAuth(auth: ActiveProviderSettings["auth"]) {
  try {
    await requireAdmin();
    if (auth !== "local_session") throw new Error("OAuth is not configured yet. Local Auth remains the only supported auth provider.");
    return await providerSettings.get();
  } catch (error) { return toActionError(error, "Could not change the auth provider."); }
}