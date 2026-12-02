// =============================================================================
// RESOURCE EDITOR TYPES (Keep the writing form and its saved data in sync)
// =============================================================================
import type {
  LibraryResource,
  ResourceType,
} from "../../shared/types/content.types";

export type CategoryOption = {
  id: string;
  name: string;
};

export type ResourceRevision = {
  id: string;
  savedAt: string;
  savedBy: string;
  snapshot: Record<string, unknown>;
};

export type EditorValues = {
  title: string;
  slug: string;
  description: string;
  body: string;
  type: ResourceType;
  url: string;
  coverImage: string;
  thumbnail: string;
  thumbnailMode: "manual" | "automatic";
  categoryId: string;
  tags: string[];
  readTime: string;
  isFeatured: boolean;
  authorName: string;
};

export type ResourceEditorProps = {
  resource?: LibraryResource;
  categories: CategoryOption[];
  revisions?: ResourceRevision[];
  availableTags?: string[];
};

export const EMPTY_EDITOR_VALUES: EditorValues = {
  title: "",
  slug: "",
  description: "",
  body: "",
  type: "article",
  url: "",
  coverImage: "",
  thumbnail: "",
  thumbnailMode: "automatic",
  categoryId: "",
  tags: [],
  readTime: "5",
  isFeatured: false,
  authorName: "",
};
