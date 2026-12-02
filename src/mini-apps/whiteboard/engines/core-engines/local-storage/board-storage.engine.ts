// ============================================================================
// SA-WHITEBOARD-LOCAL-STORAGE-ENGINE
// Saves both boards in this browser so people can return to their work later.
// A damaged or old save never stops the whiteboard from opening.
// ============================================================================
import type {
  WhiteboardBoardCollection,
  WhiteboardBoardSnapshot,
} from "../../../features/node-system/node.types";

const STORAGE_KEY = "sa.visual-whiteboard.boards.v1";

function isBoardSnapshot(value: unknown): value is WhiteboardBoardSnapshot {
  if (!value || typeof value !== "object") return false;

  const snapshot = value as Record<string, unknown>;

  return Array.isArray(snapshot.nodes) && Array.isArray(snapshot.edges);
}

export function loadWhiteboardBoards(): Partial<WhiteboardBoardCollection> | null {
  if (typeof window === "undefined") return null;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;

    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return null;

    const boards = parsed as Record<string, unknown>;

    return {
      ...(isBoardSnapshot(boards.universal) ? { universal: boards.universal } : {}),
      ...(isBoardSnapshot(boards.nextjs) ? { nextjs: boards.nextjs } : {}),
    };
  } catch {
    return null;
  }
}

export function saveWhiteboardBoards(
  boards: WhiteboardBoardCollection,
): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
    return true;
  } catch {
    return false;
  }
}
