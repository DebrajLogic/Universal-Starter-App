// ============================================================================
// SA-WHITEBOARD-ENGINE-CORE-ENGINES-STATE-HISTORY
// State History Engine: the low-level system that makes this capability work.
// ============================================================================
// Owns undo and redo snapshots through the agreed state-history setup. Every user-visible edit should have a clear and reversible history entry.
// Engines power features; they are not screens. Keep their public contracts
// small so features can use them without depending on visual components.
export {};
