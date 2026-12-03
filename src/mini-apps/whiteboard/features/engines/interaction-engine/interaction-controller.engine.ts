// ============================================================================
// SA-WB-INTERACTION-CONTROLLER
// Keeps each connection clear: choose a source, choose a target, or cancel.
// The canvas asks this controller to change state instead of guessing intent.
// ============================================================================

import type { WhiteboardInteractionState } from "./gesture-control/gesture.types";

export function createWhiteboardInteractionState(): WhiteboardInteractionState {
  return { phase: "idle", sourceNodeId: null };
}

export function beginWhiteboardConnection(
  state: WhiteboardInteractionState,
  sourceNodeId: string,
): WhiteboardInteractionState {
  if (state.phase === "awaiting-target" && state.sourceNodeId === sourceNodeId) {
    return createWhiteboardInteractionState();
  }
  return { phase: "awaiting-target", sourceNodeId };
}

export function cancelWhiteboardConnection(): WhiteboardInteractionState {
  return createWhiteboardInteractionState();
}
