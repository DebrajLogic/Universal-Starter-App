// ============================================================================
// SA-WB-GESTURE-CONTROL-CONTRACT
// Names the three pointer modes so border wiring never steals an interior drag.
// ============================================================================
export type WhiteboardGestureMode = "idle" | "wire" | "drag" | "drop";

export const WHITEBOARD_GESTURE_MODE_LABELS: Record<WhiteboardGestureMode, string> = {
  idle: "Ready for the next action",
  wire: "Connecting from a block edge",
  drag: "Moving a block from its body",
  drop: "Checking a connection target",
};
