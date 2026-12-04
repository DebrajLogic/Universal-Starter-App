// SA-GATHER-EDITOR-AND-VIEW-TYPES
// Keep capture forms and every Gather view on one clear set of data shapes.
import type {
  ResourceCollectionRecord,
  ResourceDocument,
  ResourceKind,
  ResourceRecord,
  ResourceStatus,
  ResourceTaskStatus,
} from "../../features/resources/resource.types";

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
  isPending: boolean;
  onAddResource: () => void;
  onEditResource: (resource: ResourceRecord) => void;
  onToggleFavorite: (resource: ResourceRecord) => void;
  onSetStatus: (resource: ResourceRecord, status: ResourceStatus) => void;
  onDeleteResource: (resource: ResourceRecord) => void;
  onCreateCollection: (input: { name: string; description: string }) => Promise<void>;
  onUpdateCollection: (id: string, input: { name?: string; description?: string }) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
};
