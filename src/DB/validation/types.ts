import type { ZodType } from "zod";

export type CollectionSchema = {
  collection: string;
  insert: ZodType;
  update: ZodType;
  record: ZodType;
};
