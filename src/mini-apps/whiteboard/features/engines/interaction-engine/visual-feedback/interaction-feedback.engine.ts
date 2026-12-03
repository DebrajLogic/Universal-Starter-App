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


/** SA-WB-CONNECTION-SOURCE-FEEDBACK — keeps the chosen start block in view. */
export function paintConnectSource(shell: HTMLElement | null, nodeId: string | null): void {
  if (!shell) return;
  shell.querySelectorAll<HTMLElement>("[data-connect-source='true']")
    .forEach((node) => delete node.dataset.connectSource);
  if (!nodeId) return;
  const node = Array.from(
    shell.querySelectorAll<HTMLElement>(".react-flow__node[data-id]"),
  ).find((item) => item.dataset.id === nodeId);
  if (node) node.dataset.connectSource = "true";
}

/** SA-WB-SHARED-WIRE-READY-TARGET — one signal gives every valid receiver the same border glow. */
export function paintConnectTarget(shell: HTMLElement | null, nodeId: string | null): void {
  if (!shell) return;
  shell.querySelectorAll<HTMLElement>("[data-connect-target='true']")
    .forEach((node) => delete node.dataset.connectTarget);
  if (!nodeId) return;
  const node = Array.from(
    shell.querySelectorAll<HTMLElement>(".react-flow__node[data-id]"),
  ).find((item) => item.dataset.id === nodeId);
  if (node) node.dataset.connectTarget = "true";
}
