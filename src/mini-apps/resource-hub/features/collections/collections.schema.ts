import { z } from "zod";
import type { CollectionSchema } from "@/MainApp";
import {
  CollectionCreateSchema,
  CollectionRecordSchema,
} from "../../shared/types/resource.types";

const collectionSchema: CollectionSchema = {
  collection: "resource_hub_collections",
  insert: CollectionCreateSchema.extend({ ownerId: z.string().trim().min(1) }),
  update: CollectionCreateSchema.partial().extend({
    ownerId: z.string().trim().min(1).optional(),
  }),
  record: CollectionRecordSchema,
};

export default collectionSchema;
