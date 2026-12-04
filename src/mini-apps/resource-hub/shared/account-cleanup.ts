import "server-only";

import { registerAccountCleanup } from "@/MainApp";
import { db, storage } from "@/MainApp/server";

type OwnedResource = {
  id: string;
  ownerId: string;
  fileId?: string;
};

type OwnedCollection = {
  id: string;
  ownerId: string;
};

// Remove a user's private records and original uploads before MainApp deletes
// their account. If a file removal fails, the account deletion can be retried.
registerAccountCleanup("resource_hub", async (user) => {
  const [resources, collections] = await Promise.all([
    db.getAll<OwnedResource>("resource_hub_resources"),
    db.getAll<OwnedCollection>("resource_hub_collections"),
  ]);

  const ownedResources = resources.filter((item) => item.ownerId === user.id);
  const ownedCollections = collections.filter((item) => item.ownerId === user.id);

  for (const resource of ownedResources) {
    if (resource.fileId) {
      await storage.delete("resource_hub", user.id, resource.fileId);
    }
    await db.remove("resource_hub_resources", resource.id);
  }

  for (const collection of ownedCollections) {
    await db.remove("resource_hub_collections", collection.id);
  }
});
