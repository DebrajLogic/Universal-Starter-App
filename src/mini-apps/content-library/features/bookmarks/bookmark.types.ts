// ============================================================================
// CONTENT LIBRARY — BOOKMARK TYPES
// Location: features/bookmarks/bookmark.types.ts
// Purpose: Shared bookmark record shape for queries, actions and UI.
// ============================================================================

export interface LibraryBookmark {
  id: string;
  userId: string;
  contentId: string;
  created_at?: string;
}
