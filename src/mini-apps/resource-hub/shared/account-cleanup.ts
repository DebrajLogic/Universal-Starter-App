import { registerAccountCleanup } from "@/MainApp";
import { db, storage } from "@/MainApp/server";
import type { ResourceCollectionRecord, ResourceRecord } from "../features/resources/resource.types";
import type {
  KnowledgePageItemRecord,
  KnowledgePageRecord,
} from "../features/knowledge-pages/knowledge-page.types";
import type { IntakeSessionRecord } from "../features/intake/intake-session.types";

// SA-GATHER-ACCOUNT-CLEANUP
// Remove all private captures and page links before an account is closed.
registerAccountCleanup("resource-hub", async (user) => {
  const [resources, collections, pages, pageItems, intakeSessions] = await Promise.all([
    db.getAll<ResourceRecord>("resource_hub_resources"),
    db.getAll<ResourceCollectionRecord>("resource_hub_collections"),
    db.getAll<KnowledgePageRecord>("resource_hub_knowledge_pages"),
    db.getAll<KnowledgePageItemRecord>("resource_hub_knowledge_page_items"),
    db.getAll<IntakeSessionRecord>("resource_hub_intake_sessions"),
  ]);

  const ownedResources = resources.filter((item) => item.userId === user.id);
  const ownedCollections = collections.filter((item) => item.userId === user.id);
  const ownedPages = pages.filter((item) => item.userId === user.id);
  const ownedPageItems = pageItems.filter((item) => item.userId === user.id);
  const ownedIntakeSessions = intakeSessions.filter((item) => item.userId === user.id);

  await Promise.all(ownedResources.filter((item) => item.fileId).map((item) =>
    storage.delete("resource_hub", user.id, item.fileId!)
  ));

  await Promise.all([
    ...ownedResources.map((item) => db.remove("resource_hub_resources", item.id)),
    ...ownedCollections.map((item) => db.remove("resource_hub_collections", item.id)),
    ...ownedPages.map((item) => db.remove("resource_hub_knowledge_pages", item.id)),
    ...ownedPageItems.map((item) => db.remove("resource_hub_knowledge_page_items", item.id)),
    ...ownedIntakeSessions.map((item) => db.remove("resource_hub_intake_sessions", item.id)),
  ]);
});
