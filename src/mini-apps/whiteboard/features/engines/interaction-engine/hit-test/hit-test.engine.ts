// ============================================================================
// SA-WB-INTERACTION-HIT-TEST-ENGINE
// Finds the nearest continuous block rim or root-line port in screen pixels.
// One shared test keeps hover, wire start, and wire drop using the same rules.
// ============================================================================
export type WhiteboardEdgeSide = "left" | "right" | "top" | "bottom";

// A screen-space grab zone that stays easy to hit at every canvas zoom.
export const WHITEBOARD_EDGE_HIT_SIZE = 14;

export interface WhiteboardRimHit {
  id: string;
  element: HTMLElement;
  surface: HTMLElement;
  side: WhiteboardEdgeSide;
  offset: number;
  anchorX: number;
  anchorY: number;
  distance: number;
  isSpine: boolean;
  isRing: boolean;
}

export function getNearestEdgeAnchor(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  zoom = 1,
  hitSize = WHITEBOARD_EDGE_HIT_SIZE,
): { side: WhiteboardEdgeSide; offset: number } | null {
  // The grab zone straddles the visible border. The inner card stays a drag
  // surface, while this narrow rim works from either side of the frame.

  // Measure distance to each finite edge segment, not an infinite line.
  // This keeps the wire zone tight around the real perimeter and stops a
  // pointer far beyond a corner from lighting up an unrelated side.
  const candidates = [
    {
      side: "left" as const,
      anchorX: rect.left,
      anchorY: Math.max(rect.top, Math.min(rect.bottom, clientY)),
    },
    {
      side: "right" as const,
      anchorX: rect.right,
      anchorY: Math.max(rect.top, Math.min(rect.bottom, clientY)),
    },
    {
      side: "top" as const,
      anchorX: Math.max(rect.left, Math.min(rect.right, clientX)),
      anchorY: rect.top,
    },
    {
      side: "bottom" as const,
      anchorX: Math.max(rect.left, Math.min(rect.right, clientX)),
      anchorY: rect.bottom,
    },
  ].map((candidate) => ({
    ...candidate,
    distance: Math.hypot(
      clientX - candidate.anchorX,
      clientY - candidate.anchorY,
    ),
  })).sort((a, b) => a.distance - b.distance);

  const nearest = candidates[0];
  if (!nearest || nearest.distance > hitSize) return null;

  const safeZoom = Math.max(zoom, 0.01);
  const alongEdge = nearest.side === "left" || nearest.side === "right"
    ? nearest.anchorY
    : nearest.anchorX;
  const edgeCenter = nearest.side === "left" || nearest.side === "right"
    ? rect.top + rect.height / 2
    : rect.left + rect.width / 2;
  const halfLength = (
    nearest.side === "left" || nearest.side === "right" ? rect.height : rect.width
  ) / (2 * safeZoom);
  const rawOffset = (alongEdge - edgeCenter) / safeZoom;
  const offset = Math.max(-halfLength, Math.min(halfLength, rawOffset));

  return { side: nearest.side, offset };
}

/** SA-WB-ROOT-SHAFT-HIT-TEST — measures from the visible centerline, not the zoomed node box. */
export function getNearestSpineAnchor(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  zoom = 1,
  hitSize = WHITEBOARD_EDGE_HIT_SIZE,
): { side: "left" | "right"; offset: number } | null {
  const centerX = rect.left + rect.width / 2;
  const horizontalDistance = Math.abs(clientX - centerX);
  const verticalDistance = clientY < rect.top
    ? rect.top - clientY
    : clientY > rect.bottom
      ? clientY - rect.bottom
      : 0;
  if (horizontalDistance > hitSize || verticalDistance > hitSize) return null;

  const safeZoom = Math.max(zoom, 0.01);
  const rawOffset = (clientY - (rect.top + rect.height / 2)) / safeZoom;
  const halfHeight = rect.height / (2 * safeZoom);
  return {
    side: clientX < centerX ? "left" : "right",
    offset: Math.max(-halfHeight, Math.min(halfHeight, rawOffset)),
  };
}

/** SA-WB-CONTINUOUS-ROOT-PORT — treats the full narrow spine as one connectable shaft. */
export function findNearestNodeRim(
  elements: Iterable<HTMLElement>,
  clientX: number,
  clientY: number,
  hitSize = WHITEBOARD_EDGE_HIT_SIZE,
  zoom = 1,
): WhiteboardRimHit | null {
  let best: WhiteboardRimHit | null = null;

  for (const element of elements) {
    const id = element.dataset.id;
    if (!id) continue;

    // Measure the visible card itself so hit zones follow its zoom-aware size.
    const surface = element.querySelector<HTMLElement>(
      ".whiteboard-node-card, .whiteboard-spine-hit-area",
    ) ?? element;
    const rect = surface.getBoundingClientRect();
    const isSpine = surface.classList.contains("whiteboard-spine-hit-area")
      || Boolean(surface.querySelector(".whiteboard-spine-hit-area"));
    const isRing = surface.matches("[data-component-id='SA-WB-NODE-RING']")
      || Boolean(surface.querySelector("[data-component-id='SA-WB-NODE-RING']"));
    const anchor = isSpine
      ? getNearestSpineAnchor(rect, clientX, clientY, zoom, hitSize)
      : getNearestEdgeAnchor(rect, clientX, clientY, zoom, hitSize);
    if (!anchor) continue;

    const centerX = rect.left + rect.width / 2;
    const anchorX = isSpine
      ? centerX
      : anchor.side === "left" ? rect.left
        : anchor.side === "right" ? rect.right
          : Math.max(rect.left, Math.min(rect.right, clientX));
    const anchorY = anchor.side === "top" ? rect.top
      : anchor.side === "bottom" ? rect.bottom
        : Math.max(rect.top, Math.min(rect.bottom, clientY));
    const distance = isSpine
      ? Math.hypot(
          Math.abs(clientX - centerX),
          clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0,
        )
      : Math.hypot(clientX - anchorX, clientY - anchorY);

    if (!best || distance < best.distance) {
      best = { id, element, surface, side: anchor.side, offset: anchor.offset, anchorX, anchorY, distance, isSpine, isRing };
    }
  }

  return best;
}
