// SA-RESOURCE-HUB-VIEW-TYPES
// Give each screen the same safe set of data and actions.
import type { ResourceCollectionRecord, ResourceRecord, ResourceStatus } from "../../features/resources/resource.types";

export type ResourceEditorValues = {
  title: string;
  description: string;
  type: "link" | "note" | "file";
  url?: string;
  content?: string;
  tags: string[];
  collectionId: string | null;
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