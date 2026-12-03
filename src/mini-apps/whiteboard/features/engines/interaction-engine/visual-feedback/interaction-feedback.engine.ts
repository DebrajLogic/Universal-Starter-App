// ============================================================================
// SA-WB-INTERACTION-VISUAL-FEEDBACK
// Paints hover feedback directly on the canvas DOM without writing to Zustand.
// Pointer movement stays light; only completed actions change saved board state.
// ============================================================================
import type { WhiteboardRimHit } from "../hit-test/hit-test.engine";

export function paintRimHover(hit: WhiteboardRimHit | null): void {
  document.querySelectorAll<HTMLElement>(".react-flow__node[data-rim-hover='true']")
    .forEach((node) => {
      delete node.dataset.rimHover;
      const card = node.querySelector<HTMLElement>(".whiteboard-node-card, .whiteboard-spine-hit-area");
      if (card) delete card.dataset.hoverZone;
    });

  if (!hit) return;
  hit.element.dataset.rimHover = "true";
  const surface = hit.element.querySelector<HTMLElement>(".whiteboard-node-card, .whiteboard-spine-hit-area");
  if (surface) surface.dataset.hoverZone = "edge";
}

export function moveMagneticAnchor(
  element: HTMLElement | null,
  hit: WhiteboardRimHit | null,
  shellRect: DOMRect,
): void {
  if (!element) return;
  if (!hit) {
    element.style.opacity = "0";
    return;
  }

  element.style.opacity = "1";
  element.style.left = hit.anchorX - shellRect.left + "px";
  element.style.top = hit.anchorY - shellRect.top + "px";
}
