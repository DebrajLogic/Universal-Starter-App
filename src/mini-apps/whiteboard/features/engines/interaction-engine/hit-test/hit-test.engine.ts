// ============================================================================
// SA-WB-INTERACTION-HIT-TEST-ENGINE
// Finds the nearest continuous block rim or root-line port in screen pixels.
// One shared test keeps hover, wire start, and wire drop using the same rules.
// ============================================================================
export type WhiteboardEdgeSide = "left" | "right" | "top" | "bottom";

export interface WhiteboardRimHit {
  id: string;
  element: HTMLElement;
  side: WhiteboardEdgeSide;
  offset: number;
  anchorX: number;
  anchorY: number;
  distance: number;
  isSpine: boolean;
}

export function getNearestEdgeAnchor(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  zoom = 1,
  hitSize = 10,
): { side: WhiteboardEdgeSide; offset: number } | null {
  const candidates = [
    { side: "left" as const, distance: Math.abs(clientX - rect.left) },
    { side: "right" as const, distance: Math.abs(rect.right - clientX) },
    { side: "top" as const, distance: Math.abs(clientY - rect.top) },
    { side: "bottom" as const, distance: Math.abs(rect.bottom - clientY) },
  ].sort((a, b) => a.distance - b.distance);

  const nearest = candidates[0];
  if (!nearest || nearest.distance > hitSize) return null;

  const rawOffset = nearest.side === "left" || nearest.side === "right"
    ? (clientY - (rect.top + rect.height / 2)) / Math.max(zoom, 0.01)
    : (clientX - (rect.left + rect.width / 2)) / Math.max(zoom, 0.01);
  const halfLength = (nearest.side === "left" || nearest.side === "right" ? rect.height : rect.width)
    / (2 * Math.max(zoom, 0.01));
  const offset = Math.max(-halfLength, Math.min(halfLength, rawOffset));

  return { side: nearest.side, offset };
}

/** SA-WB-CONTINUOUS-ROOT-PORT — treats the full narrow spine as one connectable shaft. */
export function findNearestNodeRim(
  elements: Iterable<HTMLElement>,
  clientX: number,
  clientY: number,
  hitSize = 10,
  zoom = 1,
): WhiteboardRimHit | null {
  let best: WhiteboardRimHit | null = null;

  for (const element of elements) {
    const id = element.dataset.id;
    if (!id) continue;

    const rect = element.getBoundingClientRect();
    const isSpine = Boolean(element.querySelector(".whiteboard-spine-hit-area"));
    const anchor = getNearestEdgeAnchor(rect, clientX, clientY, zoom, hitSize);
    if (!anchor) continue;

    const anchorX = anchor.side === "left" ? rect.left
      : anchor.side === "right" ? rect.right
      : Math.max(rect.left, Math.min(rect.right, clientX));
    const anchorY = anchor.side === "top" ? rect.top
      : anchor.side === "bottom" ? rect.bottom
      : Math.max(rect.top, Math.min(rect.bottom, clientY));
    const distance = Math.min(
      Math.abs(clientX - rect.left),
      Math.abs(clientX - rect.right),
      Math.abs(clientY - rect.top),
      Math.abs(clientY - rect.bottom),
    );

    if (!best || distance < best.distance) {
      best = { id, element, side: anchor.side, offset: anchor.offset, anchorX, anchorY, distance, isSpine };
    }
  }

  return best;
}
