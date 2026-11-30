import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const category = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).optional(),
  created_at: z.string().optional(),
});

const categorySchema: CollectionSchema = {
  collection: "ecom_categories",
  insert: z.object({ name: z.string().trim().min(1).max(80), slug: z.string().trim().min(1).optional() }),
  update: z.object({ name: z.string().trim().min(1).max(80).optional(), slug: z.string().trim().min(1).optional() }),
  record: category,
};

export default categorySchema;
