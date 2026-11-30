"use server";

import { auth, db } from "@/MainApp/server";
import { registerAccountCleanup } from "@/AUTH/account_cleanup";

const COLLECTION = "usa_notification_preferences";

export type NotificationPreferences = {
  emailUpdates: boolean;
  orderAlerts: boolean;
};

const DEFAULT_PREFERENCES: NotificationPreferences = {
  emailUpdates: true,
  orderAlerts: true,
};

type PreferenceRecord = NotificationPreferences & {
  id: string;
  user_id: string;
};

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user) throw new Error("Sign in to manage notification preferences.");
  return user;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const user = await requireUser();
  const rows = await db.getAll<PreferenceRecord>(COLLECTION);
  const saved = rows.find((row) => row.user_id === user.id);
  return saved ? {
    emailUpdates: saved.emailUpdates !== false,
    orderAlerts: saved.orderAlerts !== false,
  } : DEFAULT_PREFERENCES;
}

export async function saveNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
  const user = await requireUser();
  if (typeof preferences.emailUpdates !== "boolean" || typeof preferences.orderAlerts !== "boolean") {
    throw new Error("Choose valid notification preferences.");
  }

  const rows = await db.getAll<PreferenceRecord>(COLLECTION);
  const saved = rows.find((row) => row.user_id === user.id);
  const next = {
    user_id: user.id,
    emailUpdates: preferences.emailUpdates,
    orderAlerts: preferences.orderAlerts,
  };

  if (saved?.id) {
    await db.update(COLLECTION, saved.id, next);
  } else {
    await db.insert(COLLECTION, next);
  }

  return preferences;
}


// Remove saved preferences when the account is deleted.
registerAccountCleanup("shared-notification-preferences", async (user) => {
  const rows = await db.getAll<PreferenceRecord>(COLLECTION);
  for (const row of rows.filter((item) => item.user_id === user.id)) {
    await db.remove(COLLECTION, row.id);
  }
});
