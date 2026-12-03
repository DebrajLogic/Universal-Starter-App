// ============================================================================
// SA-WB-GRAPH-SYNC-ENGINE
// Keeps the Next.js root line, starter links, and visible graph in step.
// All completed graph edits pass through this named checkpoint.
// ============================================================================
import { syncNextJsSpine } from "../../node-system/nextjs-board.preset";
import type { WhiteboardBoardSnapshot, WhiteboardMode } from "../../node-system/node.types";

export function syncWhiteboardGraph(
  mode: WhiteboardMode,
  snapshot: WhiteboardBoardSnapshot,
): WhiteboardBoardSnapshot {
  return mode === "nextjs" ? syncNextJsSpine(snapshot) : snapshot;
}
