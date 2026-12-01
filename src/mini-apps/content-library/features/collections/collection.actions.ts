"use server";

// =============================================================================
// COLLECTION ACTIONS (Create private reading lists for each account)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";

async function requireReader() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to manage your collections.");
  }
  return user;
}

// Create a named list that belongs only to the signed-in reader.
export async function createCollection(data: {
  name: string;
  description: string;
}) {
  const user = await requireReader();
  const name = data.name.trim();
  if (name.length < 2) throw new Error("Give your collection a name.");

  const result = await db.insert("collections", {
    userId: user.id,
    name,
    description: data.description.trim(),
    contentIds: [],
  });

  revalidatePath("/content_library/my-library/collections");
  return result;
}

// Save a collection only when the current reader owns it.
export async function updateCollection(
  id: string,
  data: { name?: string; description?: string; contentIds?: string[] },
) {
  const user = await requireReader();
  const current = await db.getById<{
    id: string;
    userId: string;
  }>("collections", id);

  if (!current || current.userId !== user.id) {
    throw new Error("You cannot change this collection.");
  }

  await db.update("collections", id, data);
  revalidatePath("/content_library/my-library/collections");
}

// Delete a personal list without deleting the resources inside it.
export async function deleteCollection(id: string) {
  const user = await requireReader();
  const current = await db.getById<{
    id: string;
    userId: string;
  }>("collections", id);

  if (!current || current.userId !== user.id) {
    throw new Error("You cannot delete this collection.");
  }

  await db.remove("collections", id);
  revalidatePath("/content_library/my-library/collections");
}
