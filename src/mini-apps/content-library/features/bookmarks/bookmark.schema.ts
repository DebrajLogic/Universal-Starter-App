import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const bookmarkSchema: CollectionSchema = {
  collection: "bookmarks",
  insert: z.object({
    userId: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
  }),
  update: z.object({
    userId: z.string().trim().min(1).optional(),
    contentId: z.string().trim().min(1).optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
    created_at: z.string().optional(),
  }),
};

export default bookmarkSchema;
