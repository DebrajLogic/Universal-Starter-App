// SA-GATHER-EDITOR-AND-KNOWLEDGE-VIEW-TYPES
// Keep screen props here; shared record contracts live in /shared/types.

import type {
  ResourceCollectionRecord,
  ResourceDocument,
  ResourceKind,
  ResourceRecord,
  ResourceStatus,
  ResourceTaskStatus,
  KnowledgePageFilters,
  KnowledgePageItemRecord,
  KnowledgePageRecord,
  KnowledgePageCreateInput,
  KnowledgePageUpdateInput,
} from "../../../shared/types";

export type {
  KnowledgePageCreateInput,
  KnowledgePageUpdateInput,
};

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
