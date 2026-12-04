import "server-only";

// SA-GATHER-WORKSPACE-SNAPSHOT
// Load one private snapshot so filters and pages do not read the database per card.
import { db } from "@/MainApp/server";
import { CollectionRecordSchema } from "../collections/collection.schema";
import { ResourceRecordSchema } from "./resource.schema";
import { KnowledgePageRecordSchema } from "../knowledge-pages/knowledge-page.schema";
import { KnowledgePageItemRecordSchema } from "../knowledge-pages/knowledge-page-item.schema";
import { IntakeSessionRecordSchema } from "../intake/intake-session.schema";
import type { IntakeSessionRecord } from "../intake/intake-session.types";
import type { ResourceCollectionRecord, ResourceRecord } from "./resource.types";
import type {
  KnowledgePageItemRecord,
  KnowledgePageRecord,
} from "../knowledge-pages/knowledge-page.types";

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
    resourceRows,
    collectionRows,
    knowledgePageRows,
    knowledgePageItemRows,
    intakeSessionRows,
  ] = await Promise.all([
    db.getAll<ResourceRecord>("resource_hub_resources"),
    db.getAll<ResourceCollectionRecord>("resource_hub_collections"),
    db.getAll<KnowledgePageRecord>("resource_hub_knowledge_pages"),
    db.getAll<KnowledgePageItemRecord>("resource_hub_knowledge_page_items"),
    includeIntakeSessions
      ? db.getAll<IntakeSessionRecord>("resource_hub_intake_sessions")
      : Promise.resolve([] as IntakeSessionRecord[]),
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

  const knowledgePages = knowledgePageRows.flatMap((row) => {
    const parsed = KnowledgePageRecordSchema.safeParse(row);
    return parsed.success && parsed.data.userId === userId
      ? [parsed.data as KnowledgePageRecord]
      : [];
  }).sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  const knowledgePageItems = knowledgePageItemRows.flatMap((row) => {
    const parsed = KnowledgePageItemRecordSchema.safeParse(row);
    return parsed.success && parsed.data.userId === userId
      ? [parsed.data as KnowledgePageItemRecord]
      : [];
  }).sort((a, b) => a.sortOrder - b.sortOrder);

  const intakeSessions = intakeSessionRows.flatMap((row) => {
    const parsed = IntakeSessionRecordSchema.safeParse(row);
    return parsed.success && parsed.data.userId === userId
      ? [parsed.data as IntakeSessionRecord]
      : [];
  }).sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  return {
    resources,
    collections,
    knowledgePages,
    knowledgePageItems,
    intakeSessions,
  };
}
