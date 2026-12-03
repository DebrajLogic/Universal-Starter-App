// ============================================================================
// SA-WB-PERSISTENCE-ENGINE
// Owns save timing and the browser-storage boundary for both boards.
// A short pause batches drag updates so the browser does not write every pixel.
// ============================================================================
import type { WhiteboardBoardCollection } from "../../node-system/node.types";
import {
  loadWhiteboardBoards,
  saveWhiteboardBoards,
} from "../local-storage/board-storage.engine";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

export type WhiteboardSaveState = "ready" | "saving" | "saved" | "error";

export { loadWhiteboardBoards, saveWhiteboardBoards };

/** SA-WB-SAVE-SCHEDULER — batches board writes and returns a cleanup function. */
export function scheduleWhiteboardSave(
  boards: WhiteboardBoardCollection,
  setSaveState: (state: WhiteboardSaveState) => void,
  delay = 350,
): () => void {
  reportWhiteboardEngineActivity("persistence");
  setSaveState("saving");
  const timeout = window.setTimeout(() => {
    reportWhiteboardEngineActivity("persistence");
    setSaveState(saveWhiteboardBoards(boards) ? "saved" : "error");
  }, delay);

  return () => window.clearTimeout(timeout);
}
