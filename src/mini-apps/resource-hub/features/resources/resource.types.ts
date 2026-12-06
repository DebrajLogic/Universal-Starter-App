// SA-RESOURCE-HUB-RESOURCE-INPUT-TYPES
// Keep resource write inputs local; shared records live in /shared/types.

import type {
  ResourceDocument,
  ResourceKind,
  ResourceRecord,
  ResourceStatus,
  ResourceTaskStatus,
} from "../../shared/types";

export type {
  ResourceCollectionRecord,
  ResourceDocument,
  ResourceKind,
  ResourceRecord,
  ResourceStatus,
  ResourceTaskStatus,
} from "../../shared/types";

export type ResourceCreateInput = {
  title: string;
  description?: string;
  type: Exclude<ResourceKind, "file" | "image" | "audio">;
  url?: string;
  content?: string;
  document?: ResourceDocument;
  tags?: string[];
  collectionId?: string | null;
  collectionIds?: string[];
  codeLanguage?: string;
  taskStatus?: ResourceTaskStatus;
  dueAt?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  derivedFromId?: string;
  sourceSessionId?: string;
  sourceBlockId?: string;
};

export type ResourceUpdateInput = Partial<{
  type: ResourceKind;
  title: string;
  description: string;
  url: string;
  content: string;
  document: ResourceDocument;
  tags: string[];
  collectionId: string | null;
  collectionIds: string[];
  isFavorite: boolean;
  status: ResourceStatus;
  codeLanguage: string;
  taskStatus: ResourceTaskStatus;
  dueAt: string | null;
  sourceTitle: string;
  sourceUrl: string;
  derivedFromId: string | null;
}>;

// Keep the record type in scope for feature-local action signatures.
export type ResourceRecordForActions = ResourceRecord;
