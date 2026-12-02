// =============================================================================
// EDITOR INTERACTION TYPES (Keep cursor and undo records in one clear shape)
// =============================================================================
export type EditorSelectionPoint = {
  path: number[];
  offset: number;
};

export type EditorHistorySnapshot = {
  html: string;
  anchor: EditorSelectionPoint | null;
  focus: EditorSelectionPoint | null;
};
