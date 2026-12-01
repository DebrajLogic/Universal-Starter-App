// =============================================================================
// CONTENT COLLECTION (Protects every resource before it reaches the database)
// =============================================================================
import type { CollectionSchema } from "@/DB/validation/types";
import {
  ResourceInputSchema,
  ResourceSchema,
  ResourceUpdateSchema,
} from "./content.types";

const contentSchema: CollectionSchema = {
  collection: "content",
  insert: ResourceInputSchema,
  update: ResourceUpdateSchema,
  record: ResourceSchema,
};

export default contentSchema;
