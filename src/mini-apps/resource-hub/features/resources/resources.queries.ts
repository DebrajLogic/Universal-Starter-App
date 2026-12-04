import "server-only";

import { db } from "@/MainApp/server";
import type {
  ResourceCollectionRecord,
  ResourceRecord,
} from "../../shared/types/resource.types";

const PAGE_SIZE = 100;

// Read in small pages so a growing personal library does not need one huge scan.
async function getAllPages<T extends { id: string }>(collection: string): Promise<T[]> {
  const records: T[] = [];
  let offset = 0;

  while (true) {
    const page = db.getPage
      ? await db.getPage<T>(collection, offset, PAGE_SIZE)
      : await db.getAll<T>(collection);

    records.push(...page);
    if (!db.getPage || page.length < PAGE_SIZE) return records;
    offset += PAGE_SIZE;
  }
}

export async function getResourceHubData(ownerId: string) {
  const [allResources, allCollections] = await Promise.all([
    getAllPages<ResourceRecord>("resource_hub_resources"),
    getAllPages<ResourceCollectionRecord>("resource_hub_collections"),
  ]);

  return {
    resources: allResources.filter((item) => item.ownerId === ownerId),
    collections: allCollections.filter((item) => item.ownerId === ownerId),
  };
}
