"use server";

// SA-GATHER-INTAKE-SESSION-ACTIONS
// Save each writing session without replacing the original captured ideas.
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import {
  IntakeSessionCreateSchema,
  IntakeSessionUpdateSchema,
} from "./intake-session.schema";
import type { IntakeSessionRecord } from "./intake-session.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to use Gather.");
  }
  return user;
}

export async function createIntakeSession(
  input: unknown = {},
): Promise<IntakeSessionRecord> {
  const user = await requireUser();
  const parsed = IntakeSessionCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Start a new session.");
  }

  const saved = await db.insert<
    Omit<IntakeSessionRecord, "id" | "created_at">
  >("resource_hub_intake_sessions", {
    userId: user.id,
    title: parsed.data.title,
    document: parsed.data.document,
    updated_at: new Date().toISOString(),
  });

  revalidatePath("/resource_hub");
  return saved;
}

export async function deleteIntakeSession(id: string): Promise<void> {
  const user = await requireUser();
  if (!id) throw new Error("Choose a writing session first.");

  const current = await db.getById<IntakeSessionRecord>(
    "resource_hub_intake_sessions",
    id,
  );
  if (!current || current.userId !== user.id) {
    throw new Error("This writing session is not available.");
  }

  await db.remove("resource_hub_intake_sessions", id);
  revalidatePath("/resource_hub");
}

export async function updateIntakeSession(
  id: string,
  input: unknown,
): Promise<IntakeSessionRecord> {
  const user = await requireUser();
  if (!id) throw new Error("Choose a writing session first.");

  const current = await db.getById<IntakeSessionRecord>(
    "resource_hub_intake_sessions",
    id,
  );
  if (!current || current.userId !== user.id) {
    throw new Error("This writing session is not available.");
  }

  const parsed = IntakeSessionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check your changes.");
  }

  const saved = await db.update<Partial<IntakeSessionRecord>>(
    "resource_hub_intake_sessions",
    id,
    { ...parsed.data, updated_at: new Date().toISOString() },
  );

  revalidatePath("/resource_hub");
  return { ...current, ...saved };
}
