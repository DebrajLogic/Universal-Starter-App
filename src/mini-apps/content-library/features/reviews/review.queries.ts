import "server-only";

// =============================================================================
// REVIEW QUERIES (Show public feedback and admin moderation queues)
// =============================================================================
import { auth, db } from "@/MainApp/server";

export type LibraryReview = {
  id: string;
  userId: string;
  userName: string;
  contentId: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt?: string;
};

// Older reviews remain readable, even if they do not have a resource ID.
function normalizeReviews(rows: unknown[]): LibraryReview[] {
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.userId !== "string") return [];
    if (typeof item.userName !== "string" || typeof item.comment !== "string") return [];
    const rating = Number(item.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return [];
    const visibility = item.isVisible ?? item.visible ?? true;
    return [{
      id: item.id,
      userId: item.userId,
      userName: item.userName,
      contentId: typeof item.contentId === "string" ? item.contentId : "",
      rating,
      comment: item.comment,
      isVisible: visibility !== false && visibility !== "false",
      createdAt: typeof item.createdAt === "string" ? item.createdAt : undefined,
    }];
  });
}

// Readers can see public feedback and their own hidden review.
export async function getPublicReviews(
  contentId?: string,
  ownUserId?: string,
) {
  const rows = await db.getAll<unknown>("reviews");
  return normalizeReviews(rows).filter((review) =>
    (!contentId || review.contentId === contentId) &&
    (review.isVisible || review.userId === ownUserId),
  );
}

// Admins can see hidden reviews and decide what stays public.
export async function getAllReviews() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) {
    throw new Error("Only a library admin can manage reviews.");
  }
  const rows = await db.getAll<unknown>("reviews");
  return normalizeReviews(rows).sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || ""),
  );
}
