"use server";
import { revalidatePath } from "next/cache";
import { localJsonAuth } from "./local-auth";
import {
  providerSettings,
  type ActiveProviderSettings,
} from "./provider-settings";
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

  if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
    throw new Error("Only a MainApp admin can change provider settings.");
  }

  return user;
}

async function requireSuperAdmin() {
  const user = await localJsonAuth.getCurrentUser();

  if (!user || user.role !== "super_admin") {
    throw new Error("Only a super admin can change platform settings.");
  }

  return user;
}

export async function getActiveProviderSettings(): Promise<
  ActiveProviderSettings | ActionError
> {
  try {
    return await providerSettings.get();
  } catch (error) {
    return toActionError(error, "Could not load provider settings.");
  }
}

export async function selectMainAppDatabase(
  database: ActiveProviderSettings["database"],
) {
  try {
    await requireAdmin();

    if (
      database !== "local-json" &&
      database !== "appwrite" &&
      database !== "mongodb"
    ) {
      throw new Error("This database provider is not supported.");
    }

    const settings = await providerSettings.get();

    if (!settings.availableDatabases.includes(database)) {
      throw new Error("This database provider is disabled by the super admin.");
    }

    const adapter = await getDbAdapterByKey(database);
    const collection =
      database === "mongodb"
        ? "usa_provider_check"
        : database === "appwrite"
          ? "content"
          : "diagnostics";

    await adapter.db.getAll(collection);

    return await providerSettings.setDatabase(database);
  } catch (error) {
    return toActionError(error, "Could not change the database provider.");
  }
}

export async function setDatabaseProviderAvailability(
  database: ActiveProviderSettings["database"],
  enabled: boolean,
) {
  try {
    await requireSuperAdmin();

    if (
      database !== "local-json" &&
      database !== "appwrite" &&
      database !== "mongodb"
    ) {
      throw new Error("This database provider is not supported.");
    }

    const current = await providerSettings.get();

    if (!enabled && current.database === database) {
      throw new Error(
        "This is the active MainApp database. Switch MainApp to another database before disabling it.",
      );
    }

    // Keep app assignments intact; never move their data behind the scenes.
    const next = await providerSettings.setDatabaseAvailability(
      database,
      enabled,
    );

    revalidatePath("/[mini_app]/[[...slug]]", "page");

    return {
      ok: true as const,
      availableDatabases: next.availableDatabases,
    };
  } catch (error) {
    return toActionError(error, "Could not update database availability.");
  }
}

export async function selectMainAppAuth(
  auth: ActiveProviderSettings["auth"],
) {
  try {
    await requireAdmin();

    if (auth !== "local_session") {
      throw new Error(
        "OAuth is not configured yet. Local Auth remains the only supported auth provider.",
      );
    }

    return await providerSettings.get();
  } catch (error) {
    return toActionError(error, "Could not change the auth provider.");
  }
}

export async function getMiniAppRuntimeSettings() {
  try {
    await requireSuperAdmin();

    const global = await providerSettings.get();
    const defaults = Object.fromEntries(
      Object.entries(MINI_APP_SWITCHES).map(([id, app]) => [
        id,
        {
          enabled: app.enabled,
          database: global.database,
          auth: "local_session" as const,
        },
      ]),
    );

    return {
      ok: true as const,
      settings: await providerSettings.getMiniApps(defaults),
    };
  } catch (error) {
    return toActionError(error, "Could not load mini-app settings.");
  }
}

// Only the Super Admin can open or close a mini-app to public traffic.
export async function setMiniAppEnabled(appId: string, enabled: boolean) {
  try {
    await requireSuperAdmin();

    const cleanAppId = appId.trim();
    const app = MINI_APP_SWITCHES[cleanAppId];

    if (!app) throw new Error("Unknown mini-app.");
    if (typeof enabled !== "boolean") {
      throw new Error("Choose whether this mini-app should be enabled.");
    }

    const global = await providerSettings.get();
    const fallback = {
      enabled: app.enabled,
      database: global.database,
      auth: "local_session" as const,
    };
    const settings = await providerSettings.setMiniApp(
      cleanAppId,
      { enabled },
      fallback,
    );

    revalidatePath("/[mini_app]/[[...slug]]", "page");

    return { ok: true as const, settings };
  } catch (error) {
    return toActionError(error, "Could not update this mini-app.");
  }
}

export async function updateMiniAppRuntimeSettings(
  appId: string,
  patch: Partial<MiniAppProviderSettings>,
) {
  try {
    await requireAdmin();

    const app = MINI_APP_SWITCHES[appId];

    if (!app) throw new Error("Unknown mini-app.");

    if (
      patch.database !== undefined &&
      patch.database !== "local-json" &&
      patch.database !== "appwrite" &&
      patch.database !== "mongodb"
    ) {
      throw new Error("This database provider is not supported.");
    }

    if (patch.auth !== undefined && patch.auth !== "local_session") {
      throw new Error("This authentication provider is not configured.");
    }

    const global = await providerSettings.get();
    const fallback = {
      enabled: app.enabled,
      database: global.database,
      auth: "local_session" as const,
    };
    const existing = await providerSettings.getMiniApp(appId, fallback);
    const selectedDatabase = patch.database ?? existing.database;

    if (!global.availableDatabases.includes(selectedDatabase)) {
      throw new Error(
        "This mini-app is assigned to a database provider that the super admin has disabled.",
      );
    }

    if (patch.database) {
      const adapter = await getDbAdapterByKey(patch.database);
      const collection =
        patch.database === "mongodb"
          ? "usa_provider_check"
          : patch.database === "appwrite"
            ? "content"
            : "diagnostics";

      await adapter.db.getAll(collection);
    }

    const settings = await providerSettings.setMiniApp(
      appId,
      patch,
      fallback,
    );

    revalidatePath("/[mini_app]/[[...slug]]", "page");

    return { ok: true as const, settings };
  } catch (error) {
    return toActionError(error, "Could not update mini-app settings.");
  }
}
