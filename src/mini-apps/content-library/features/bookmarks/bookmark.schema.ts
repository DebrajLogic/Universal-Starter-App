// =============================================================================
// BOOKMARK COLLECTION (Tracks each user's saved reading list)
// =============================================================================
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const bookmarkRecord = z.object({
  id: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  contentId: z.string().trim().min(1),
  status: z.enum(["saved", "reading", "completed"]).default("saved"),
  created_at: z.string().optional(),
});

const bookmarkSchema: CollectionSchema = {
  collection: "bookmarks",
  insert: z.object({
    userId: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
    status: z.enum(["saved", "reading", "completed"]).default("saved"),
  }),
  update: z.object({
    status: z.enum(["saved", "reading", "completed"]).optional(),
  }),
  record: bookmarkRecord,
};

export default bookmarkSchema;
