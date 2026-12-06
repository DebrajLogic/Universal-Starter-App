// SA-GATHER-EDITOR-AND-KNOWLEDGE-VIEW-TYPES
// Keep every screen connected to the same capture and page data shapes.
import type {
  ResourceCollectionRecord,
  ResourceDocument,
  ResourceKind,
  ResourceRecord,
  ResourceStatus,
  ResourceTaskStatus,
} from "../../../features/resources/resource.types";
import type {
  KnowledgePageFilters,
  KnowledgePageItemRecord,
  KnowledgePageRecord,
} from "../../../features/knowledge-pages/knowledge-page.types";

export type ResourceEditorValues = {
  title: string;
  description: string;
  type: ResourceKind;
  url?: string;
  content?: string;
  document?: ResourceDocument;
  tags: string[];
  collectionId: string | null;
  collectionIds: string[];
  codeLanguage?: string;
  taskStatus?: ResourceTaskStatus;
  dueAt?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  file?: File;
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

export type ResourceHubViewProps = {
  resources: ResourceRecord[];
  collections: ResourceCollectionRecord[];
  knowledgePages: KnowledgePageRecord[];
  knowledgePageItems: KnowledgePageItemRecord[];
  isPending: boolean;
  onAddResource: () => void;
  onEditResource: (resource: ResourceRecord) => void;
  onSplitResource: (resource: ResourceRecord) => void;
  onToggleFavorite: (resource: ResourceRecord) => void;
  onSetStatus: (resource: ResourceRecord, status: ResourceStatus) => void;
  onDeleteResource: (resource: ResourceRecord) => void;
  onCreateCollection: (input: { name: string; description: string }) => Promise<void>;
  onUpdateCollection: (id: string, input: { name?: string; description?: string }) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onCreateKnowledgePage: (input: KnowledgePageCreateInput) => Promise<KnowledgePageRecord>;
  onUpdateKnowledgePage: (id: string, input: KnowledgePageUpdateInput) => Promise<KnowledgePageRecord>;
  onDeleteKnowledgePage: (id: string) => Promise<void>;
  onAddKnowledgePageItem: (pageId: string, resourceId: string) => Promise<KnowledgePageItemRecord>;
  onRemoveKnowledgePageItem: (pageId: string, itemId: string) => Promise<void>;
};
