// ============================================================================
// SA-WHITEBOARD-ENGINE-CORE-ENGINES-SPATIAL-CANVAS
// Spatial Canvas Engine: the low-level system that makes this capability work.
// ============================================================================
// Owns the infinite canvas viewport, pan and zoom behavior, snap-to-grid rules, minimap state, and canvas coordinates. It does not own the architecture data itself.
// Engines power features; they are not screens. Keep their public contracts
// small so features can use them without depending on visual components.
export {};
