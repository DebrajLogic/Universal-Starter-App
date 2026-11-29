import "server-only";

import { db } from "@/MainApp/server";
import type { LibraryReview } from "./review.types";

export async function getLibraryReviews(): Promise<LibraryReview[]> {
  const reviews = await db.reviews.get<LibraryReview>();
  return reviews.sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime() || 0;
    const dateB = new Date(b.createdAt).getTime() || 0;
    return dateB - dateA;
  });
}
