// ============================================================================
// SA-WB-DROP-AND-SNAP-ENGINE
// Lands freeform blocks on a calm 24px grid without changing Next.js depth lanes.
// ============================================================================
export const WHITEBOARD_DROP_GRID_SIZE = 24;

export function snapWhiteboardDrop(
  position: { x: number; y: number },
  gridSize = WHITEBOARD_DROP_GRID_SIZE,
): { x: number; y: number } {
  return {
    x: Math.round(position.x / gridSize) * gridSize,
    y: Math.round(position.y / gridSize) * gridSize,
  };
}
