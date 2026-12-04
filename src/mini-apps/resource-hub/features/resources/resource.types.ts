// SA-RESOURCE-HUB-RESOURCE-TYPES
// Keep every saved item on one predictable shape for views and actions.
export type ResourceKind = "link" | "note" | "file";
export type ResourceStatus = "inbox" | "active" | "trash";

export interface ResourceRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  type: ResourceKind;
  url?: string;
  content?: string;
  fileId?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  tags: string[];
  collectionId: string | null;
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
  type: "link" | "note";
  url?: string;
  content?: string;
  tags?: string[];
  collectionId?: string | null;
};

export type ResourceUpdateInput = Partial<{
  title: string;
  description: string;
  url: string;
  content: string;
  tags: string[];
  collectionId: string | null;
  isFavorite: boolean;
  status: ResourceStatus;
}>;