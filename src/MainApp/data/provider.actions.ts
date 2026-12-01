"use server";
import { revalidatePath } from "next/cache";
import { localJsonAuth } from "./local-auth";
import { providerSettings, type ActiveProviderSettings } from "./provider-settings";
import { getDbAdapterByKey } from "@/MainApp/adapters/db";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type { MiniAppProviderSettings } from "./provider-settings";
type ActionError = { ok: false; error: string };
function toActionError(error: unknown, fallback: string): ActionError {
  const message = error instanceof Error ? error.message : fallback;
  console.error("[MainApp] Provider action failed:", error);
  return { ok: false, error: message || fallback };
}
async function requireAdmin() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "super_admin")) throw new Error("Only a MainApp admin can change provider settings.");
  return user;
}

async function requireSuperAdmin() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "super_admin") throw new Error("Only a super admin can change provider availability.");
  return user;
}
export async function getActiveProviderSettings(): Promise<ActiveProviderSettings | ActionError> {
  try { return await providerSettings.get(); }
  catch (error) { return toActionError(error, "Could not load provider settings."); }
}
export async function selectMainAppDatabase(database: ActiveProviderSettings["database"]) {
  try {
    await requireAdmin();
    if (database !== "local-json" && database !== "appwrite" && database !== "mongodb") throw new Error("This database provider is not supported.");
    const settings = await providerSettings.get();
    if (!settings.availableDatabases.includes(database)) throw new Error("This database provider is disabled by the super admin.");
    const adapter = await getDbAdapterByKey(database);
    await adapter.db.getAll(database === "mongodb" ? "usa_provider_check" : database === "appwrite" ? "content" : "diagnostics");
    return await providerSettings.setDatabase(database);
  } catch (error) { return toActionError(error, "Could not change the database provider."); }
}
export async function setDatabaseProviderAvailability(database: ActiveProviderSettings["database"], enabled: boolean) {
  try {
    await requireSuperAdmin();
    if (database !== "local-json" && database !== "appwrite" && database !== "mongodb") throw new Error("This database provider is not supported.");
    const current = await providerSettings.get();
    if (!enabled && current.database === database) {
      throw new Error("This is the active MainApp database. Switch MainApp to another database before disabling it.");
    }
    // Mini-app assignments are deliberately kept when a provider is disabled.
    // The affected apps are blocked with a clear warning until an admin assigns
    // an enabled provider. The system never switches them automatically.
    const next = await providerSettings.setDatabaseAvailability(database, enabled);
    revalidatePath("/[mini_app]/[[...slug]]", "page");
    revalidatePath("/");
    return { ok: true as const, availableDatabases: next.availableDatabases };
  } catch (error) { return toActionError(error, "Could not update database availability."); }
}

export async function selectMainAppAuth(auth: ActiveProviderSettings["auth"]) {
  try {
    await requireAdmin();
    if (auth !== "local_session") throw new Error("OAuth is not configured yet. Local Auth remains the only supported auth provider.");
    return await providerSettings.get();
  } catch (error) { return toActionError(error, "Could not change the auth provider."); }
}

export async function getMiniAppRuntimeSettings() {
  try {
    const global = await providerSettings.get();
    const defaults = Object.fromEntries(Object.entries(MINI_APP_SWITCHES).map(([id, app]) => [id, {
      enabled: app.enabled, database: global.database, auth: "local_session" as const,
    }]));
    return { ok: true as const, settings: await providerSettings.getMiniApps(defaults) };
  } catch (error) { return toActionError(error, "Could not load mini-app settings."); }
}

export async function updateMiniAppRuntimeSettings(
  appId: string,
  patch: Partial<MiniAppProviderSettings>
) {
  try {
    await requireAdmin();
    const app = MINI_APP_SWITCHES[appId];
    if (!app) throw new Error("Unknown mini-app.");
    if (patch.database !== undefined && patch.database !== "local-json" && patch.database !== "appwrite" && patch.database !== "mongodb") {
      throw new Error("This database provider is not supported.");
    }
    if (patch.auth !== undefined && patch.auth !== "local_session") {
      throw new Error("This authentication provider is not configured.");
    }
    const global = await providerSettings.get();
    const fallback = { enabled: app.enabled, database: global.database, auth: "local_session" as const };
    const existing = await providerSettings.getMiniApp(appId, fallback);
    const selectedDatabase = patch.database ?? existing.database;
    if (!global.availableDatabases.includes(selectedDatabase)) {
      throw new Error("This mini-app is assigned to a database provider that the super admin has disabled.");
    }
    if (patch.database) {
      const adapter = await getDbAdapterByKey(patch.database);
      await adapter.db.getAll(patch.database === "mongodb" ? "usa_provider_check" : patch.database === "appwrite" ? "content" : "diagnostics");
    }
    const settings = await providerSettings.setMiniApp(appId, patch, fallback);
    revalidatePath("/[mini_app]/[[...slug]]", "page");
    revalidatePath("/");
    return { ok: true as const, settings };
  } catch (error) { return toActionError(error, "Could not update mini-app settings."); }
}

/** Verify the shared Local JSON Auth service through the current admin session. */
export async function testMiniAppAuthConnection(appId: string) {
  try {
    const user = await requireAdmin();
    if (!MINI_APP_SWITCHES[appId]) throw new Error("Unknown mini-app.");
    return {
      ok: true as const,
      provider: "local_session" as const,
      message: "MainApp Local JSON Auth accepted the current " + user.role.replace("_", " ") + " session.",
    };
  } catch (error) {
    return toActionError(error, "Could not verify the authentication service.");
  }
}
