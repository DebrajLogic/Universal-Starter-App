// ============================================================================
// SA-WB-OBJECT-ENGINE
// Owns the shared facts about a block: its default title, size, and true position.
// The graph store uses these helpers so object rules stay out of state wiring.
// ============================================================================

import type {
  WhiteboardBoardSnapshot,
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardNodeKind,
} from "../../node-system/node.types";
import {
  NEXTJS_MIN_NODE_X,
  NEXTJS_MIN_NODE_Y,
  NEXTJS_ROOT_ID,
} from "../../node-system/nextjs-board.preset";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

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

// SA-WB-OBJECT-CREATION — builds a new block with the right board-mode defaults.
export function createWhiteboardNode(
  mode: WhiteboardMode,
  kind: WhiteboardNodeKind,
  position: { x: number; y: number },
  id: string,
): WhiteboardFlowNode {
  reportWhiteboardEngineActivity("object");
  return {
    id,
    type: "whiteboard",
    position: mode === "nextjs"
      ? {
          x: Math.max(position.x, NEXTJS_MIN_NODE_X),
          y: Math.max(position.y, NEXTJS_MIN_NODE_Y),
        }
      : position,
    ...(mode === "nextjs" ? { style: { width: 210, height: 44 } } : {}),
    data: {
      title: getWhiteboardNodeTitle(kind),
      subtitle: "",
      description: "",
      kind,
      ...(mode === "nextjs" ? { treeParentId: NEXTJS_ROOT_ID, depth: 1 } : {}),
    },
  };
}

// SA-WB-OBJECT-PATCH — updates one block without changing its identity or links.
export function patchWhiteboardNodeData(
  nodes: WhiteboardFlowNode[],
  id: string,
  patch: Partial<WhiteboardNodeData>,
): WhiteboardFlowNode[] {
  reportWhiteboardEngineActivity("object");
  return nodes.map((node) => {
    if (node.id !== id || node.type !== "whiteboard") return node;
    return { ...node, data: { ...node.data, ...patch } };
  });
}

// SA-WB-OBJECT-DELETE — removes one block and its connected wires as one graph edit.
export function removeWhiteboardNode(
  board: WhiteboardBoardSnapshot,
  id: string,
): WhiteboardBoardSnapshot {
  reportWhiteboardEngineActivity("object");
  return {
    nodes: board.nodes.filter((node) => node.id !== id),
    edges: board.edges.filter((edge) => edge.source !== id && edge.target !== id),
  };
}

function sortParentsBeforeChildren(nodes: WhiteboardFlowNode[]): WhiteboardFlowNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const getDepth = (node: WhiteboardFlowNode) => {
    let depth = 0;
    let parentId = node.parentId;
    const visited = new Set<string>();
    while (parentId && !visited.has(parentId)) {
      visited.add(parentId);
      const parent = byId.get(parentId);
      if (!parent) break;
      depth += 1;
      parentId = parent.parentId;
    }
    return depth;
  };
  return [...nodes].sort((a, b) => getDepth(a) - getDepth(b));
}

/** SA-WB-OBJECT-GROUP — wraps selected blocks while keeping their canvas positions. */
export function createWhiteboardContainerForSelection(
  board: WhiteboardBoardSnapshot,
  selectedIds: string[],
): { nodes: WhiteboardFlowNode[]; id: string } | null {
  reportWhiteboardEngineActivity("object");
  const selectedIdSet = new Set(selectedIds);
  const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
  const selectedNodes = board.nodes.filter((node) =>
    selectedIdSet.has(node.id)
    && node.type === "whiteboard"
    && node.data.kind !== "root"
    && node.data.kind !== "ring",
  );

  const topLevelNodes = selectedNodes.filter((node) => {
    let parentId = node.parentId;
    const visited = new Set<string>();
    while (parentId && !visited.has(parentId)) {
      if (selectedIdSet.has(parentId)) return false;
      visited.add(parentId);
      parentId = nodesById.get(parentId)?.parentId;
    }
    return true;
  });
  if (topLevelNodes.length < 2) return null;

  const absolutePositions = topLevelNodes.map((node) => ({
    node,
    position: getWhiteboardAbsolutePosition(node, nodesById),
    size: getWhiteboardNodeSize(node),
  }));
  const minX = Math.min(...absolutePositions.map((item) => item.position.x));
  const minY = Math.min(...absolutePositions.map((item) => item.position.y));
  const maxX = Math.max(...absolutePositions.map((item) => item.position.x + item.size.width));
  const maxY = Math.max(...absolutePositions.map((item) => item.position.y + item.size.height));
  const paddingX = 30;
  const headerHeight = 48;
  const paddingBottom = 30;
  const groupAbsolute = { x: minX - paddingX, y: minY - headerHeight };
  const width = Math.max(240, maxX - minX + paddingX * 2);
  const height = Math.max(170, maxY - minY + headerHeight + paddingBottom);

  const parentIds = new Set(topLevelNodes.map((node) => node.parentId ?? ""));
  const sharedParentId = parentIds.size === 1 ? topLevelNodes[0].parentId : undefined;
  const treeParentIds = new Set(
    topLevelNodes.map((node) => node.data.treeParentId ?? ""),
  );
  const sharedTreeParentId = treeParentIds.size === 1
    ? [...treeParentIds][0] || undefined
    : undefined;
  const sharedParent = sharedParentId ? nodesById.get(sharedParentId) : undefined;
  const sharedParentAbsolute = sharedParent
    ? getWhiteboardAbsolutePosition(sharedParent, nodesById)
    : { x: 0, y: 0 };
  const id = globalThis.crypto.randomUUID();

  const container: WhiteboardFlowNode = {
    id,
    type: "whiteboard",
    position: {
      x: groupAbsolute.x - sharedParentAbsolute.x,
      y: groupAbsolute.y - sharedParentAbsolute.y,
    },
    ...(sharedParentId ? { parentId: sharedParentId, extent: "parent" as const } : {}),
    style: { width, height },
    data: {
      title: "New container",
      subtitle: topLevelNodes.length + " blocks",
      description: "A group of related whiteboard blocks",
      kind: "container",
      ...(sharedTreeParentId ? { treeParentId: sharedTreeParentId } : {}),
    },
    selected: true,
    draggable: true,
    deletable: true,
  };

  const movedNodes = absolutePositions.map(({ node, position }) => ({
    ...node,
    position: {
      x: position.x - groupAbsolute.x,
      y: position.y - groupAbsolute.y,
    },
    parentId: id,
    extent: "parent" as const,
    selected: false,
  }));

  const nextNodes = board.nodes
    .filter((node) => !topLevelNodes.some((selected) => selected.id === node.id))
    .concat(container, movedNodes);
  return { nodes: sortParentsBeforeChildren(nextNodes), id };
}
