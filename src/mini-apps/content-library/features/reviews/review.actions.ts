"use server";

// =============================================================================
// REVIEW ACTIONS (Keep reader feedback useful and safe)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { ResourceSchema } from "../../shared/types/content.types";

async function requireReader() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to leave a review.");
  }
  return user;
}

// A reader can leave one review on each published resource.
export async function createReview(data: {
  contentId: string;
  rating: number;
  comment: string;
}) {
  const user = await requireReader();
  const comment = data.comment.trim();

  if (!data.contentId || data.rating < 1 || data.rating > 5) {
    throw new Error("Choose a rating and resource.");
  }
  if (comment.length < 3 || comment.length > 1000) {
    throw new Error("Write a review between 3 and 1,000 characters.");
  }

  const resourceRow = await db.getById<unknown>("content", data.contentId);
  const resource = ResourceSchema.safeParse(resourceRow);
  if (!resource.success || !resource.data.isPublished) {
    throw new Error("This resource is no longer available.");
  }

  const reviews = await db.getAll<{
    id: string;
    userId: string;
    contentId?: string;
  }>("reviews");
  if (reviews.some((item) =>
    item.userId === user.id && item.contentId === data.contentId,
  )) {
    throw new Error("You have already reviewed this resource.");
  }

  await db.insert("reviews", {
    userId: user.id,
    userName: user.name,
    contentId: data.contentId,
    rating: data.rating,
    comment,
    isVisible: true,
    createdAt: new Date().toISOString(),
  });

  revalidatePath("/content_library/resource/" + data.contentId);
  revalidatePath("/content_library/admin/reviews");
}

// Only admins can hide or remove a review.
export async function moderateReview(
  id: string,
  isVisible: boolean,
) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) {
    throw new Error("Only a library admin can moderate reviews.");
  }

  await db.update("reviews", id, { isVisible });
  revalidatePath("/content_library/admin/reviews");
  revalidatePath("/content_library");
}

// Remove a review after confirming the admin role.
export async function deleteReview(id: string) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) {
    throw new Error("Only a library admin can delete reviews.");
  }

  await db.remove("reviews", id);
  revalidatePath("/content_library/admin/reviews");
}
