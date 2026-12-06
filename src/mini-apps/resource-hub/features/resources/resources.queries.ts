import "server-only";

// SA-GATHER-WORKSPACE-SNAPSHOT
// Read owned records in pages so a large account does not need a full table scan
// in one response. Independent collections still load at the same time.

import { db } from "@/MainApp/server";
import type { BaseRecord } from "@/MainApp/server";
import { CollectionRecordSchema } from "../collections/collection.schema";
import { ResourceRecordSchema } from "./resource.schema";
import { KnowledgePageRecordSchema } from "../knowledge-pages/knowledge-page.schema";
import { KnowledgePageItemRecordSchema } from "../knowledge-pages/knowledge-page-item.schema";
import { IntakeSessionRecordSchema } from "../intake/intake-session.schema";
import type { IntakeSessionRecord } from "../intake/intake-session.types";
import type {
  ResourceCollectionRecord,
  ResourceRecord,
} from "./resource.types";
import type {
  KnowledgePageItemRecord,
  KnowledgePageRecord,
} from "../knowledge-pages/knowledge-page.types";

const RESOURCE_HUB_PAGE_SIZE = 100;

type RecordParser<T> = {
  safeParse(
    value: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: unknown };
};

async function getOwnedRecords<T extends BaseRecord>(
  collection: string,
  schema: RecordParser<T>,
  userId: string,
): Promise<T[]> {
  const owned: T[] = [];
  let offset = 0;

  while (true) {
    const page = db.getPage
      ? await db.getPage<T>(
          collection,
          offset,
          RESOURCE_HUB_PAGE_SIZE,
        )
      : await db.getAll<T>(collection);

    for (const row of page) {
      const parsed = schema.safeParse(row);

      if (
        parsed.success &&
        (parsed.data as T & { userId?: string }).userId === userId
      ) {
        owned.push(parsed.data);
      }
    }

    if (!db.getPage || page.length < RESOURCE_HUB_PAGE_SIZE) break;
    offset += page.length;
  }

  return owned;
}

export async function getResourceHubData(
  userId: string,
  includeIntakeSessions = false,
): Promise<{
  resources: ResourceRecord[];
  collections: ResourceCollectionRecord[];
  knowledgePages: KnowledgePageRecord[];
  knowledgePageItems: KnowledgePageItemRecord[];
  intakeSessions: IntakeSessionRecord[];
}> {
  const [
    resources,
    collections,
    knowledgePages,
    knowledgePageItems,
    intakeSessions,
  ] = await Promise.all([
    getOwnedRecords(
      "resource_hub_resources",
      ResourceRecordSchema,
      userId,
    ),
    getOwnedRecords(
      "resource_hub_collections",
      CollectionRecordSchema,
      userId,
    ),
    getOwnedRecords(
      "resource_hub_knowledge_pages",
      KnowledgePageRecordSchema,
      userId,
    ),
    getOwnedRecords(
      "resource_hub_knowledge_page_items",
      KnowledgePageItemRecordSchema,
      userId,
    ),
    includeIntakeSessions
      ? getOwnedRecords(
          "resource_hub_intake_sessions",
          IntakeSessionRecordSchema,
          userId,
        )
      : Promise.resolve([] as IntakeSessionRecord[]),
  ]);

  resources.sort((a, b) =>
    (b.created_at ?? "").localeCompare(a.created_at ?? ""),
  );
  collections.sort((a, b) => a.name.localeCompare(b.name));
  knowledgePages.sort((a, b) =>
    (b.updated_at ?? "").localeCompare(a.updated_at ?? ""),
  );
  knowledgePageItems.sort((a, b) => a.sortOrder - b.sortOrder);
  intakeSessions.sort((a, b) =>
    (b.updated_at ?? "").localeCompare(a.updated_at ?? ""),
  );

  return {
    resources,
    collections,
    knowledgePages,
    knowledgePageItems,
    intakeSessions,
  };
}
