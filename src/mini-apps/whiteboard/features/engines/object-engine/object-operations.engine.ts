// ============================================================================
// SA-WB-OBJECT-ENGINE
// Owns the shared facts about a block: its default title, size, and true position.
// The graph store uses these helpers so object rules stay out of state wiring.
// ============================================================================

import type {
  WhiteboardFlowNode,
  WhiteboardNodeKind,
} from "../../node-system/node.types";

/** SA-WB-OBJECT-TITLE — gives each new block a useful name from the first click. */
export function getWhiteboardNodeTitle(kind: WhiteboardNodeKind): string {
  const titles: Record<WhiteboardNodeKind, string> = {
    root: "New application",
    section: "New section",
    note: "New note",
    folder: "New folder",
    page: "page.tsx",
    component: "New component",
    api: "New API route",
    database: "Server / DB",
    route: "New route",
    view: "New view",
    feature: "New feature",
    engine: "New engine",
    shared: "New shared module",
    container: "New container",
    ring: "Parked group",
  };

  return titles[kind];
}

/** SA-WB-OBJECT-ABSOLUTE-POSITION — resolves nested blocks to canvas coordinates. */
export function getWhiteboardAbsolutePosition(
  node: WhiteboardFlowNode,
  nodesById: Map<string, WhiteboardFlowNode>,
): { x: number; y: number } {
  let x = node.position.x;
  let y = node.position.y;
  let parentId = node.parentId;
  const visited = new Set<string>();

  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = nodesById.get(parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    parentId = parent.parentId;
  }

  return { x, y };
}

/** SA-WB-OBJECT-SIZE — uses the saved size, with safe defaults for older blocks. */
export function getWhiteboardNodeSize(
  node: WhiteboardFlowNode,
): { width: number; height: number } {
  const style = node.style ?? {};
  const width = node.width ?? (Number(style.width) || 160);
  const height = node.height ?? (Number(style.height) || 72);
  return { width, height };
}
