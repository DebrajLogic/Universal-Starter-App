// ============================================================================
// SA-WB-INTERACTION-STATE-CONTRACT
// Names the active tool and the one step the board is waiting for.
// ============================================================================

export type WhiteboardGestureMode = "idle" | "wire" | "drag" | "drop";
export type WhiteboardActiveTool = "select" | "connect";
export type WhiteboardInteractionPhase = "idle" | "awaiting-target";

export interface WhiteboardInteractionState {
  phase: WhiteboardInteractionPhase;
  sourceNodeId: string | null;
}

export const WHITEBOARD_GESTURE_MODE_LABELS: Record<WhiteboardGestureMode, string> = {
  idle: "Ready for the next action",
  wire: "Connecting blocks",
  drag: "Moving a block",
  drop: "Checking a connection target",
};
