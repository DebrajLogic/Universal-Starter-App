import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const promptSchema: CollectionSchema = {
  collection: "ecom_ai_prompts",
  insert: z.object({
    name: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(12000),
  }),
  update: z.object({
    name: z.string().trim().min(1).max(120).optional(),
    body: z.string().trim().min(1).max(12000).optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(12000),
    created_at: z.string().optional(),
  }),
};

export default promptSchema;
