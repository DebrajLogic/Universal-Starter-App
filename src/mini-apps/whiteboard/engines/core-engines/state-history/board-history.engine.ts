// ============================================================================
// SA-WHITEBOARD-STATE-HISTORY-ENGINE
// Gives every board edit an undo and redo path through Zundo history.
// The canvas calls these small actions instead of managing history itself.
// ============================================================================
import { useWhiteboardStore } from "../../../features/graph-engine/board.store";

export function undoBoardChange(): void {
  useWhiteboardStore.temporal.getState().undo();
}

export function redoBoardChange(): void {
  useWhiteboardStore.temporal.getState().redo();
}

export function clearBoardHistory(): void {
  useWhiteboardStore.temporal.getState().clear();
}
