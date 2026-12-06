// SA-GATHER-SHARED-RECORD-TYPES
// Keep records used across workspace features in one neutral data contract.

export type ResourceKind =
  | "link"
  | "note"
  | "idea"
  | "tip"
  | "file"
  | "image"
  | "audio"
  | "code"
  | "quote"
  | "task";

export type ResourceStatus = "inbox" | "active" | "archive" | "trash";
export type ResourceTaskStatus = "todo" | "doing" | "done";
export type ResourceDocument = Record<string, unknown>;

export interface ResourceRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: ResourceKind;
  url?: string;
  content?: string;
  originalContent?: string;
  originalDocument?: ResourceDocument;
  document?: ResourceDocument;
  fileId?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  tags: string[];
  collectionId: string | null;
  collectionIds?: string[];
  codeLanguage?: string;
  taskStatus?: ResourceTaskStatus;
  dueAt?: string | null;
  sourceTitle?: string;
  sourceUrl?: string;
  derivedFromId?: string;
  sourceSessionId?: string;
  sourceBlockId?: string;
  isFavorite: boolean;
  status: ResourceStatus;
  created_at?: string;
  updated_at: string;
}

export interface ResourceCollectionRecord {
  id: string;
  userId: string;
  name: string;
  description: string;
  created_at?: string;
  updated_at: string;
}

export type KnowledgePageFilters = {
  query: string;
  tags: string[];
  collectionIds: string[];
  types: ResourceKind[];
  includeInbox: boolean;
  includeArchive: boolean;
  match: "any" | "all";
};


export type KnowledgePageCreateInput = {
  title: string;
  description: string;
  filters: KnowledgePageFilters;
};

export type KnowledgePageUpdateInput = Partial<{
  title: string;
  description: string;
  document: ResourceDocument;
  filters: KnowledgePageFilters;
  isFavorite: boolean;
}>;

export interface KnowledgePageRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  document?: ResourceDocument;
  filters: KnowledgePageFilters;
  isFavorite: boolean;
  created_at?: string;
  updated_at: string;
}

export interface KnowledgePageItemRecord {
  id: string;
  userId: string;
  pageId: string;
  resourceId: string;
  sectionTitle: string;
  sortOrder: number;
  created_at?: string;
}

export type IntakeDocument = Record<string, unknown>;

export interface IntakeSessionRecord {
  id: string;
  userId: string;
  title: string;
  document: IntakeDocument;
  created_at?: string;
  updated_at: string;
}
