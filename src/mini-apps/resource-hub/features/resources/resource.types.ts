// SA-RESOURCE-HUB-UNIVERSAL-RESOURCE-TYPES
// Give every capture one shared shape so it can appear in any Gather view.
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
  /** First text capture. Updates never replace this value. */
  originalContent?: string;
  /** First structured draft, kept untouched when the working document changes. */
  originalDocument?: ResourceDocument;
  /** Structured editor content; old plain-text records remain valid. */
  document?: ResourceDocument;
  fileId?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  tags: string[];
  /** Legacy first collection, retained for older screens and records. */
  collectionId: string | null;
  /** New many-to-many collection support without a second database table. */
  collectionIds?: string[];
  codeLanguage?: string;
  taskStatus?: ResourceTaskStatus;
  dueAt?: string;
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
