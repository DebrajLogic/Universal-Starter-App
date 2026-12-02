// ============================================================================
// SA-WHITEBOARD-VIEWS-NAVIGATION-MAP
// This map mirrors the visible whiteboard navigation so each screen has a home.
// ============================================================================
export const WHITEBOARD_VIEW_NAVIGATION = {
  home: ["whiteboard-home"],
  workspace: [
    "universal-canvas",
    "nextjs-canvas",
    "boards/board-list",
    "boards/board-editor",
    "boards/board-settings",
    "project-explorer",
  ],
  architecture: ["overview", "routes", "components", "data-flow", "security", "dependencies"],
  templates: ["template-gallery", "template-preview"],
  scanner: ["project-picker", "scan-progress", "scan-results"],
  simulator: ["flow-simulator", "simulation-history"],
  history: ["undo-history", "visual-diff"],
  settings: ["general", "canvas", "appearance", "storage"],
} as const;
