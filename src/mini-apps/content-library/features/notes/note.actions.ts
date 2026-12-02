"use server";

// =============================================================================
// NOTE ACTIONS (Give readers a private place to capture what matters)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { ResourceSchema } from "../../shared/types/content.types";

async function requireReader() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to write private notes.");
  }
  return user;
}

// Save one private note for this reader and a published resource.
export async function saveResourceNote(contentId: string, body: string) {
  const user = await requireReader();
  if (!contentId) throw new Error("Choose a resource first.");

  const resourceRow = await db.getById<unknown>("content", contentId);
  const resource = ResourceSchema.safeParse(resourceRow);
  if (!resource.success || !resource.data.isPublished) {
    throw new Error("This resource is no longer available.");
  }

  const cleanBody = body.trim();
  if (cleanBody.length > 5000) {
    throw new Error("Keep your note under 5,000 characters.");
  }

  const notes = await db.getAll<{
    id: string;
    userId: string;
    contentId: string;
  }>("notes");
  const existing = notes.find(
    (item) => item.userId === user.id && item.contentId === contentId,
  );

  if (existing) {
    await db.update("notes", existing.id, {
      body: cleanBody,
      updatedAt: new Date().toISOString(),
    });
  } else if (cleanBody) {
    await db.insert("notes", {
      userId: user.id,
      contentId,
      body: cleanBody,
      updatedAt: new Date().toISOString(),
    });
  }

  revalidatePath("/content_library/my-library");
  revalidatePath("/content_library/resource/" + contentId);
}
