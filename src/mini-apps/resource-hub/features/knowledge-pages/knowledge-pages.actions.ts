"use server";

// SA-GATHER-KNOWLEDGE-PAGE-ACTIONS
// Build living article pages while every linked capture stays in its own record.
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import {
  KnowledgePageCreateSchema,
  KnowledgePageUpdateSchema,
} from "./knowledge-page.schema";
import type {
  KnowledgePageItemRecord,
  KnowledgePageRecord,
} from "./knowledge-page.types";
import type { ResourceRecord } from "../resources/resource.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to manage Knowledge Pages.");
  }
  return user;
}

async function getOwnedPage(id: string, userId: string) {
  const page = await db.getById<KnowledgePageRecord>(
    "resource_hub_knowledge_pages",
    id,
  );
  if (!page || page.userId !== userId) {
    throw new Error("This Knowledge Page is not available.");
  }
  return page;
}

async function verifyCollections(ids: string[], userId: string) {
  const rows = await Promise.all(ids.map((id) =>
    db.getById<{ id: string; userId: string }>("resource_hub_collections", id)
  ));
  if (rows.some((row) => !row || row.userId !== userId)) {
    throw new Error("One of those collections is not available.");
  }
}

function refreshWorkspace() {
  revalidatePath("/resource_hub");
}

export async function createKnowledgePage(
  input: unknown,
): Promise<KnowledgePageRecord> {
  const user = await requireUser();
  const parsed = KnowledgePageCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the page details.");
  }
  await verifyCollections(parsed.data.filters.collectionIds, user.id);

  const saved = await db.insert<Omit<KnowledgePageRecord, "id" | "created_at">>(
    "resource_hub_knowledge_pages",
    {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      ...(parsed.data.document ? { document: parsed.data.document } : {}),
      filters: parsed.data.filters,
      isFavorite: false,
      updated_at: new Date().toISOString(),
    },
  );
  refreshWorkspace();
  return saved;
}

export async function updateKnowledgePage(
  id: string,
  input: unknown,
): Promise<KnowledgePageRecord> {
  const user = await requireUser();
  const current = await getOwnedPage(id, user.id);
  const parsed = KnowledgePageUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the page details.");
  }
  if (parsed.data.filters) {
    await verifyCollections(parsed.data.filters.collectionIds, user.id);
  }

  const saved = await db.update<Partial<KnowledgePageRecord>>(
    "resource_hub_knowledge_pages",
    id,
    { ...parsed.data, updated_at: new Date().toISOString() },
  );
  refreshWorkspace();
  return { ...current, ...saved };
}

export async function addKnowledgePageItem(
  pageId: string,
  resourceId: string,
  sectionTitle = "Collected material",
): Promise<KnowledgePageItemRecord> {
  const user = await requireUser();
  await getOwnedPage(pageId, user.id);
  const resource = await db.getById<ResourceRecord>(
    "resource_hub_resources",
    resourceId,
  );
  if (!resource || resource.userId !== user.id || resource.status === "trash") {
    throw new Error("That capture is not available.");
  }

  const rows = await db.getAll<KnowledgePageItemRecord>(
    "resource_hub_knowledge_page_items",
  );
  const existing = rows.find((row) =>
    row.userId === user.id &&
    row.pageId === pageId &&
    row.resourceId === resourceId
  );
  if (existing) return existing;

  const pageItems = rows.filter((row) =>
    row.userId === user.id && row.pageId === pageId
  );
  const saved = await db.insert<Omit<KnowledgePageItemRecord, "id" | "created_at">>(
    "resource_hub_knowledge_page_items",
    {
      userId: user.id,
      pageId,
      resourceId,
      sectionTitle: sectionTitle.trim().slice(0, 100) || "Collected material",
      sortOrder: pageItems.length,
    },
  );
  refreshWorkspace();
  return saved;
}

export async function removeKnowledgePageItem(
  pageId: string,
  itemId: string,
): Promise<void> {
  const user = await requireUser();
  await getOwnedPage(pageId, user.id);
  const item = await db.getById<KnowledgePageItemRecord>(
    "resource_hub_knowledge_page_items",
    itemId,
  );
  if (!item || item.userId !== user.id || item.pageId !== pageId) {
    throw new Error("That page item is not available.");
  }
  await db.remove("resource_hub_knowledge_page_items", itemId);
  refreshWorkspace();
}

export async function deleteKnowledgePage(id: string): Promise<void> {
  const user = await requireUser();
  await getOwnedPage(id, user.id);
  const rows = await db.getAll<KnowledgePageItemRecord>(
    "resource_hub_knowledge_page_items",
  );
  const items = rows.filter((row) => row.userId === user.id && row.pageId === id);
  await Promise.all(items.map((item) =>
    db.remove("resource_hub_knowledge_page_items", item.id)
  ));
  await db.remove("resource_hub_knowledge_pages", id);
  refreshWorkspace();
}
