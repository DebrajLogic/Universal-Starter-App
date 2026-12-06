import { registerAccountCleanup } from "@/MainApp";
import type { BaseRecord } from "@/MainApp";
import { db, storage } from "@/MainApp/server";

// SA-GATHER-ACCOUNT-CLEANUP
// Delete only Resource Hub-owned records before an account is closed.

type OwnedRecord = BaseRecord & { userId: string };
type OwnedResource = OwnedRecord & { fileId?: string };

registerAccountCleanup("resource-hub", async (user) => {
  const [resources, collections, pages, pageItems, intakeSessions] =
    await Promise.all([
      db.getAll<OwnedResource>("resource_hub_resources"),
      db.getAll<OwnedRecord>("resource_hub_collections"),
      db.getAll<OwnedRecord>("resource_hub_knowledge_pages"),
      db.getAll<OwnedRecord>("resource_hub_knowledge_page_items"),
      db.getAll<OwnedRecord>("resource_hub_intake_sessions"),
    ]);

  const ownedResources = resources.filter(
    (item) => item.userId === user.id,
  );
  const ownedCollections = collections.filter(
    (item) => item.userId === user.id,
  );
  const ownedPages = pages.filter((item) => item.userId === user.id);
  const ownedPageItems = pageItems.filter(
    (item) => item.userId === user.id,
  );
  const ownedIntakeSessions = intakeSessions.filter(
    (item) => item.userId === user.id,
  );

  await Promise.all(
    ownedResources
      .filter((item) => item.fileId)
      .map((item) =>
        storage.delete("resource_hub", user.id, item.fileId as string),
      ),
  );

  await Promise.all([
    ...ownedResources.map((item) =>
      db.remove("resource_hub_resources", item.id),
    ),
    ...ownedCollections.map((item) =>
      db.remove("resource_hub_collections", item.id),
    ),
    ...ownedPages.map((item) =>
      db.remove("resource_hub_knowledge_pages", item.id),
    ),
    ...ownedPageItems.map((item) =>
      db.remove("resource_hub_knowledge_page_items", item.id),
    ),
    ...ownedIntakeSessions.map((item) =>
      db.remove("resource_hub_intake_sessions", item.id),
    ),
  ]);
});
