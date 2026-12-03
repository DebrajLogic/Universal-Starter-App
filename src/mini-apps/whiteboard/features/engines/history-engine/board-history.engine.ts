// ============================================================================
// SA-WB-HISTORY-ENGINE
// Gives every saved board edit an undo and redo path through Zundo history.
// Canvas views call this boundary instead of reaching into store internals.
// ============================================================================
import { useWhiteboardStore } from "../core-engines/graph-engine/board.store";

export function undoBoardChange(): void {
  useWhiteboardStore.temporal.getState().undo();
}

export function redoBoardChange(): void {
  useWhiteboardStore.temporal.getState().redo();
}

export function clearBoardHistory(): void {
  useWhiteboardStore.temporal.getState().clear();
}
