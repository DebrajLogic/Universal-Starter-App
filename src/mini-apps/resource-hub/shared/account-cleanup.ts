import { registerAccountCleanup } from "@/MainApp";
import { db, storage } from "@/MainApp/server";
import type { ResourceCollectionRecord, ResourceRecord } from "../features/resources/resource.types";

// SA-RESOURCE-HUB-ACCOUNT-CLEANUP
// Remove a person's saved files and records before MainApp closes their account.
registerAccountCleanup("resource-hub", async (user) => {
  const [resources, collections] = await Promise.all([
    db.getAll<ResourceRecord>("resource_hub_resources"),
    db.getAll<ResourceCollectionRecord>("resource_hub_collections"),
  ]);

  const ownedResources = resources.filter((item) => item.userId === user.id);
  const ownedCollections = collections.filter((item) => item.userId === user.id);

  for (const resource of ownedResources) {
    if (resource.fileId) {
      await storage.delete("resource_hub", user.id, resource.fileId);
    }
  }

  for (const resource of ownedResources) {
    await db.remove("resource_hub_resources", resource.id);
  }

  for (const collection of ownedCollections) {
    await db.remove("resource_hub_collections", collection.id);
  }
});