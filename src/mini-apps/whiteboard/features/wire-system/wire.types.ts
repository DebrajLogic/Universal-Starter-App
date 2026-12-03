// ============================================================================
// SA-WB-WIRE-TYPES
// Gives every connection a saved type, so its look survives reloads and edits.
// ============================================================================
export type WhiteboardWireType = "structure" | "function" | "other";

export type WhiteboardWireEdgeType =
  | "structureWire"
  | "functionWire"
  | "otherWire";

export type WhiteboardWireRouting = "orthogonal" | "curved";
