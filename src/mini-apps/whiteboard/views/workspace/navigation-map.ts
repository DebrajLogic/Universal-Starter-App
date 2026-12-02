// ============================================================================
// SA-WHITEBOARD-WORKSPACE-NAVIGATION-MAP
// This map keeps the main workbench tabs easy to find and maintain.
// ============================================================================

export const WHITEBOARD_WORKSPACE_NAVIGATION = {
  canvas: "workspace/canvas",
  boards: {
    list: "workspace/boards/board-list",
    editor: "workspace/boards/board-editor",
    settings: "workspace/boards/board-settings",
  },
  projectExplorer: "workspace/project-explorer",
} as const;
