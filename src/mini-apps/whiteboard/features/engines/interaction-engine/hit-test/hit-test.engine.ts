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
  isRing: boolean;
}

export function getNearestEdgeAnchor(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  zoom = 1,
  hitSize = 10,
): { side: WhiteboardEdgeSide; offset: number } | null {
  // The inside belongs to dragging. Wires only start in the outside margin.
  // This keeps every pixel of node content and padding safe for moving blocks.
  const isInsideNode = clientX >= rect.left
    && clientX <= rect.right
    && clientY >= rect.top
    && clientY <= rect.bottom;
  if (isInsideNode) return null;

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
  hitSize = 10,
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
  hitSize = 10,
  zoom = 1,
): WhiteboardRimHit | null {
  let best: WhiteboardRimHit | null = null;

  for (const element of elements) {
    const id = element.dataset.id;
    if (!id) continue;

    const rect = element.getBoundingClientRect();
    const isSpine = Boolean(element.querySelector(".whiteboard-spine-hit-area"));
    const isRing = Boolean(element.querySelector("[data-component-id='SA-WB-NODE-RING']"));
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
      best = { id, element, side: anchor.side, offset: anchor.offset, anchorX, anchorY, distance, isSpine, isRing };
    }
  }

  return best;
}


/** SA-WB-FACING-CONNECTION-ANCHOR — points each wire toward the block it joins. */
export function getFacingNodeAnchor(
  rect: DOMRect,
  otherRect: DOMRect,
  zoom = 1,
  isSpine = false,
): {
  side: WhiteboardEdgeSide;
  offset: number;
  clientX: number;
  clientY: number;
} {
  const safeZoom = Math.max(zoom, 0.01);
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const otherCenterX = otherRect.left + otherRect.width / 2;
  const otherCenterY = otherRect.top + otherRect.height / 2;

  if (isSpine) {
    const anchorY = Math.max(rect.top, Math.min(rect.bottom, otherCenterY));
    return {
      side: otherCenterX < centerX ? "left" : "right",
      offset: (anchorY - centerY) / safeZoom,
      clientX: centerX,
      clientY: anchorY,
    };
  }

  const deltaX = otherCenterX - centerX;
  const deltaY = otherCenterY - centerY;
  const horizontalPull = Math.abs(deltaX) / Math.max(rect.width, 1);
  const verticalPull = Math.abs(deltaY) / Math.max(rect.height, 1);

  if (horizontalPull >= verticalPull) {
    return {
      side: deltaX >= 0 ? "right" : "left",
      offset: 0,
      clientX: deltaX >= 0 ? rect.right : rect.left,
      clientY: centerY,
    };
  }

  return {
    side: deltaY >= 0 ? "bottom" : "top",
    offset: 0,
    clientX: centerX,
    clientY: deltaY >= 0 ? rect.bottom : rect.top,
  };
}
