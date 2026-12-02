// ============================================================================
// SA-WHITEBOARD-ENGINE-CORE-ENGINES-REACTIVE-GRAPH
// Reactive Graph Engine: the low-level system that makes this capability work.
// ============================================================================
// Owns the graph state updates and subscriptions that keep nodes and connections in sync. Zustand holds the model; the canvas renders it.
// Engines power features; they are not screens. Keep their public contracts
// small so features can use them without depending on visual components.
export {};
