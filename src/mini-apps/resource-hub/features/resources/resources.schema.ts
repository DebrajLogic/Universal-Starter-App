import { z } from "zod";
import type { CollectionSchema } from "@/MainApp";
import {
  ResourceCreateSchema,
  ResourceRecordSchema,
  ResourceUpdateSchema,
} from "../../shared/types/resource.types";

const resourceSchema: CollectionSchema = {
  collection: "resource_hub_resources",
  insert: ResourceCreateSchema.extend({
    ownerId: z.string().trim().min(1),
    status: z.enum(["inbox", "library", "trash"]).default("inbox"),
    collectionIds: z.array(z.string()).default([]),
    isFavorite: z.boolean().default(false),
    updatedAt: z.string().optional(),
  }),
  update: ResourceUpdateSchema.extend({
    status: z.enum(["inbox", "library", "trash"]).optional(),
    collectionIds: z.array(z.string()).optional(),
    isFavorite: z.boolean().optional(),
    updatedAt: z.string().optional(),
  }),
  record: ResourceRecordSchema,
};

export default resourceSchema;
