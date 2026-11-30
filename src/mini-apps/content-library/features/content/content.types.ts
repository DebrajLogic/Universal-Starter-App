// ============================================================================
// CONTENT LIBRARY — RESOURCE TYPES
// Shared data shapes for resource forms, database queries, and UI components.
// ============================================================================

export type ResourceType = 'article' | 'link' | 'video' | 'note' | 'file';

export interface LibraryResource {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  type: ResourceType;
  url?: string;
  categoryId?: string;
  tags: string[];
  isPublished: boolean;
  createdBy: string;
  created_at?: string;
}
