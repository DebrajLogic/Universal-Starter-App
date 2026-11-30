import type { z } from "zod";

export type CollectionSchema = {
  collection: string;
  insert: z.ZodType;
  update: z.ZodType;
  record: z.ZodType;
};
