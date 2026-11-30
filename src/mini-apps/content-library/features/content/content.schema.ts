import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const resourceFields = {
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().max(2000).optional(),
  type: z.enum(["article", "link", "video", "note", "file"]),
  url: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  tags: z.array(z.string().trim().min(1)).max(20).default([]),
  isPublished: z.boolean().default(false),
  createdBy: z.string().trim().min(1),
};

const resourceSchema: CollectionSchema = {
  collection: "content",
  insert: z.object(resourceFields),
  update: z.object({
    title: z.string().trim().min(1).max(160).optional(),
    slug: z.string().trim().min(1).optional(),
    description: z.string().trim().max(2000).optional(),
    type: z.enum(["article", "link", "video", "note", "file"]).optional(),
    url: z.string().trim().optional(),
    categoryId: z.string().trim().optional(),
    tags: z.array(z.string().trim().min(1)).max(20).optional(),
    isPublished: z.boolean().optional(),
    createdBy: z.string().trim().min(1).optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    ...resourceFields,
    created_at: z.string().optional(),
  }),
};

export default resourceSchema;
