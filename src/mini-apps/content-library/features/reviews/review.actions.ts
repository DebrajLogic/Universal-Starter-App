"use server";

import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { LibraryReview } from "./review.types";

async function requireReviewUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to write a review.");
  }
  return user;
}

function validateReview(input: { rating: number; comment: string }) {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new Error("Choose a rating from 1 to 5.");
  }
  const comment = input.comment.trim();
  if (comment.length < 3 || comment.length > 1000) {
    throw new Error("Review must be between 3 and 1,000 characters.");
  }
  return comment;
}

export async function createLibraryReview(input: { rating: number; comment: string }) {
  const user = await requireReviewUser();
  const comment = validateReview(input);
  const review = await db.reviews.create<Omit<LibraryReview, "id">>({
    userId: user.id,
    userName: user.name,
    rating: input.rating,
    comment,
    createdAt: new Date().toISOString(),
  });
  revalidatePath("/content_library");
  return review;
}

export async function updateLibraryReview(id: string, input: { rating: number; comment: string }) {
  const user = await requireReviewUser();
  const existing = await db.reviews.getById<LibraryReview>(id);
  if (!existing) throw new Error("Review not found.");
  if (existing.userId !== user.id && !auth.hasAccess(user.role, "admin")) {
    throw new Error("You can only edit your own review.");
  }
  const comment = validateReview(input);
  const updated = await db.reviews.update<Partial<LibraryReview>>(id, {
    rating: input.rating,
    comment,
    updatedAt: new Date().toISOString(),
  });
  revalidatePath("/content_library");
  return updated;
}

export async function deleteLibraryReview(id: string) {
  const user = await requireReviewUser();
  const existing = await db.reviews.getById<LibraryReview>(id);
  if (!existing) return;
  if (existing.userId !== user.id && !auth.hasAccess(user.role, "admin")) {
    throw new Error("You can only delete your own review.");
  }
  await db.reviews.delete(id);
  revalidatePath("/content_library");
}
