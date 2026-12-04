import "server-only";

// SA-RESOURCE-HUB-RESOURCE-QUERIES
// Load one private workspace snapshot so the browser does not re-read per card.
import { db } from "@/MainApp/server";
import { CollectionRecordSchema } from "../collections/collection.schema";
import { ResourceRecordSchema } from "./resource.schema";
import type { ResourceCollectionRecord, ResourceRecord } from "./resource.types";

export async function getResourceHubData(userId: string): Promise<{
  resources: ResourceRecord[];
  collections: ResourceCollectionRecord[];
}> {
  const [resourceRows, collectionRows] = await Promise.all([
    db.getAll<ResourceRecord>("resource_hub_resources"),
    db.getAll<ResourceCollectionRecord>("resource_hub_collections"),
  ]);

  const resources = resourceRows.flatMap((row) => {
    const parsed = ResourceRecordSchema.safeParse(row);
    return parsed.success && parsed.data.userId === userId
      ? [parsed.data as ResourceRecord]
      : [];
  }).sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));

  const collections = collectionRows.flatMap((row) => {
    const parsed = CollectionRecordSchema.safeParse(row);
    return parsed.success && parsed.data.userId === userId
      ? [parsed.data as ResourceCollectionRecord]
      : [];
  }).sort((a, b) => a.name.localeCompare(b.name));

  return { resources, collections };
}