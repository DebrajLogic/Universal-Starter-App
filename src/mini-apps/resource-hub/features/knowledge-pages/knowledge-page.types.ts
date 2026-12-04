// SA-GATHER-KNOWLEDGE-PAGE-TYPES
// Keep each article page linked to its original captures and clear filter rules.
import type { ResourceDocument, ResourceKind } from "../resources/resource.types";

export type KnowledgePageFilters = {
  query: string;
  tags: string[];
  collectionIds: string[];
  types: ResourceKind[];
  includeInbox: boolean;
  includeArchive: boolean;
  match: "any" | "all";
};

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
