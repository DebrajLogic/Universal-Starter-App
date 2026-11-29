"use server";

import { auth, db, services } from "@/MainApp/server";
import { providerSettings } from "@/MainApp/data/provider-settings";

const TEST_PREFIX = "__MAINAPP_DB_TEST__";

export interface DatabaseTestRecord {
  id: string;
  title: string;
  description: string;
  type: "note";
  url: string;
  isPublished: boolean;
  createdBy: string;
  tags?: string[];
  created_at?: string;
}

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !services.access.hasAccess(user.role, "user")) {
    throw new Error("Sign in to test database storage.");
  }
  return user;
}

export async function listDatabaseTestRecords() {
  const user = await requireUser();
  const settings = await providerSettings.get();
  const rows = await db.content.get<DatabaseTestRecord>();
  return {
    provider: settings.database,
    records: rows
      .filter((row) => row.createdBy === user.id && row.title.startsWith(TEST_PREFIX))
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")),
  };
}

export async function saveDatabaseTestRecord(message: string) {
  const user = await requireUser();
  const cleanMessage = message.trim();
  if (!cleanMessage || cleanMessage.length > 120) {
    throw new Error("Enter a message between 1 and 240 characters.");
  }

  const settings = await providerSettings.get();
  const record = await db.content.create<DatabaseTestRecord>({
    title: TEST_PREFIX + cleanMessage,
    tags: [],
    description: "MainApp database switch test record",
    type: "note",
    url: "",
    isPublished: false,
    createdBy: user.id,
  });

  return {
    provider: settings.database,
    record,
  };
}

export async function deleteDatabaseTestRecord(id: string) {
  const user = await requireUser();
  const record = await db.content.getById<DatabaseTestRecord>(id);
  if (!record || record.createdBy !== user.id || !record.title.startsWith(TEST_PREFIX)) {
    throw new Error("Test record not found.");
  }
  await db.content.delete(id);
}
