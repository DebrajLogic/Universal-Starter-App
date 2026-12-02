// ============================================================================
// SA-WHITEBOARD-ENGINES-MAP
// This map shows which low-level engines power the whiteboard's features.
// ============================================================================

export const WHITEBOARD_ENGINE_GROUPS = {
  core: [
    "spatial-canvas",
    "reactive-graph",
    "physics-animation",
    "state-history",
    "architecture-sync",
    "parser",
    "auto-layout",
    "architecture-validation",
    "local-storage",
  ],
  superpowers: [
    "typed-contract",
    "shared-component-detection",
    "flow-simulation",
    "wireframe-builder",
    "semantic-zoom",
    "visual-diff",
    "code-generation",
  ],
  support: ["project-scanner", "file-access"],
} as const;
