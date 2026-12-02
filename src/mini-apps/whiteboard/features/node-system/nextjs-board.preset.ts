// ============================================================================
// SA-NEXTJS-WHITEBOARD-DEPTH-SYSTEM
// Keeps every file on the root's right and gives each folder depth its own lane.
// Gentle snapping makes deep project trees easy to scan without locking vertical placement.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type {
  WhiteboardFlowNode,
  WhiteboardBoardSnapshot,
  WhiteboardNodeData,
  WhiteboardSpineData,
} from "./node.types";

export const NEXTJS_SPINE_ID = "application-spine";
export const NEXTJS_ROOT_ID = "application-root";
export const NEXTJS_SPINE_X = 796;
export const NEXTJS_SPINE_Y = 160;
export const NEXTJS_MIN_NODE_X = 1000;
export const NEXTJS_MIN_NODE_Y = 220;

// Each lane is wide enough for a compact module pill and a little breathing room.
export const NEXTJS_DEPTH_LANE_BASE_X = 700;
export const NEXTJS_DEPTH_LANE_STEP = 280;
export const NEXTJS_DEPTH_LANE_WIDTH = 260;
export const NEXTJS_DEPTH_ONE_NODE_X = 1000;
export const NEXTJS_DEPTH_SNAP_DISTANCE = 92;

const NEXTJS_NODE_WIDTH = 210;
const NEXTJS_NODE_HEIGHT = 44;
const DEFAULT_SPINE_HEIGHT = 1010;
const FREE_HANDLE_SPACING = 34;

interface StarterBlock {
  id: string;
  title: string;
  subtitle: string;
  kind: WhiteboardNodeData["kind"];
  row: number;
}

/** SA-WB-SNAP-TO-DEPTH-COLUMN — gently pulls a block into the nearest depth lane. */
export function snapToDepthColumn(x: number): {
  x: number;
  depth: number;
  snapped: boolean;
} {
  const depth = Math.max(
    1,
    Math.round((x - NEXTJS_DEPTH_ONE_NODE_X) / NEXTJS_DEPTH_LANE_STEP) + 1,
  );
  const laneX = getDepthColumnX(depth);
  const snapped = Math.abs(x - laneX) <= NEXTJS_DEPTH_SNAP_DISTANCE;

  return {
    x: snapped ? laneX : x,
    depth,
    snapped,
  };
}

/** Gives nested folders a stable horizontal home even when the parent moves. */
export function getDepthColumnX(depth: number): number {
  const safeDepth = Math.max(1, Math.floor(depth));
  return NEXTJS_DEPTH_ONE_NODE_X + (safeDepth - 1) * NEXTJS_DEPTH_LANE_STEP;
}

// These familiar root folders make the starter map feel like a real Next.js project.
const STARTER_BLOCKS: StarterBlock[] = [
  { id: "starter-src", title: "src/", subtitle: "App source code", kind: "folder", row: 0 },
  { id: "starter-public", title: "public/", subtitle: "Static files", kind: "folder", row: 1 },
  { id: "starter-app", title: "app/", subtitle: "App Router routes and layouts", kind: "folder", row: 2 },
  { id: "starter-components", title: "components/", subtitle: "Reusable UI components", kind: "folder", row: 3 },
  { id: "starter-views", title: "views/", subtitle: "Screen layouts", kind: "folder", row: 4 },
  { id: "starter-features", title: "features/", subtitle: "Feature workflows", kind: "folder", row: 5 },
  { id: "starter-shared", title: "shared/", subtitle: "Reusable app building blocks", kind: "folder", row: 6 },
  { id: "starter-ui", title: "ui/", subtitle: "Shared interface pieces", kind: "folder", row: 7 },
  { id: "starter-package", title: "package.json", subtitle: "Scripts and dependencies", kind: "page", row: 8 },
  { id: "starter-tsconfig", title: "tsconfig.json", subtitle: "TypeScript settings", kind: "page", row: 9 },
  { id: "starter-next-config", title: "next.config.ts", subtitle: "Next.js settings", kind: "page", row: 10 },
  { id: "starter-node-modules", title: "node_modules/", subtitle: "Installed packages", kind: "folder", row: 11 },
];

function createStarterCard(block: StarterBlock): WhiteboardFlowNode {
  return {
    id: block.id,
    type: "whiteboard",
    position: {
      x: NEXTJS_MIN_NODE_X,
      y: 230 + block.row * 68,
    },
    style: { width: NEXTJS_NODE_WIDTH, height: NEXTJS_NODE_HEIGHT },
    data: {
      title: block.title,
      subtitle: block.subtitle,
      description: "",
      kind: block.kind,
      starter: true,
      treeParentId: NEXTJS_ROOT_ID,
      depth: 1,
    },
    draggable: true,
    deletable: true,
  };
}

function getAbsolutePosition(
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

function getAbsoluteY(
  node: WhiteboardFlowNode,
  nodesById: Map<string, WhiteboardFlowNode>,
): number {
  return getAbsolutePosition(node, nodesById).y;
}

function getNodeHeight(node: WhiteboardFlowNode): number {
  return node.height ?? (Number(node.style?.height) || NEXTJS_NODE_HEIGHT);
}

function getTreeDepth(
  node: WhiteboardFlowNode,
  nodesById: Map<string, WhiteboardFlowNode>,
  visited = new Set<string>(),
): number {
  if (node.id === NEXTJS_ROOT_ID || node.type === "spine") return 0;
  if (node.type === "whiteboard" && node.data.kind === "ring") return 0;
  if (visited.has(node.id)) return 1;
  visited.add(node.id);

  if (node.type === "whiteboard") {
    const parentId = node.data.treeParentId;
    const parent = parentId ? nodesById.get(parentId) : undefined;
    if (
      parent
      && parent.id !== NEXTJS_ROOT_ID
      && parent.type === "whiteboard"
      && parent.data.kind === "folder"
    ) {
      return getTreeDepth(parent, nodesById, visited) + 1;
    }

    if (node.parentId) {
      const flowParent = nodesById.get(node.parentId);
      if (flowParent && flowParent.id !== NEXTJS_ROOT_ID) {
        return getTreeDepth(flowParent, nodesById, visited) + 1;
      }
    }

    return snapToDepthColumn(getAbsolutePosition(node, nodesById).x).depth;
  }

  return 0;
}

/** SA-WB-NEXTJS-SPINE-SYNC — keeps every block attached while depth lanes change. */
export function syncNextJsSpine(
  snapshot: WhiteboardBoardSnapshot,
): WhiteboardBoardSnapshot {
  const originalSpine = snapshot.nodes.find(
    (node) => node.id === NEXTJS_SPINE_ID && node.type === "spine",
  );
  if (!originalSpine || originalSpine.type !== "spine") return snapshot;

  const originalNodesById = new Map(snapshot.nodes.map((node) => [node.id, node]));
  const ringGroupIds = new Set<string>();
  snapshot.edges.forEach((edge) => {
    const sourceNode = originalNodesById.get(edge.source);
    const targetNode = originalNodesById.get(edge.target);
    if (
      sourceNode?.type === "whiteboard"
      && sourceNode.data.kind === "ring"
      && targetNode?.id !== NEXTJS_ROOT_ID
    ) {
      ringGroupIds.add(targetNode?.id ?? "");
    }
    if (
      targetNode?.type === "whiteboard"
      && targetNode.data.kind === "ring"
      && sourceNode?.id !== NEXTJS_ROOT_ID
    ) {
      ringGroupIds.add(sourceNode?.id ?? "");
    }
  });
  let hasNewRingMember = true;
  while (hasNewRingMember) {
    hasNewRingMember = false;
    snapshot.nodes.forEach((node) => {
      if (
        node.type === "whiteboard"
        && node.data.treeParentId
        && ringGroupIds.has(node.data.treeParentId)
        && !ringGroupIds.has(node.id)
      ) {
        ringGroupIds.add(node.id);
        hasNewRingMember = true;
      }
    });
  }
  const positionedNodes = snapshot.nodes.map((node) => {
    if (
      node.type !== "whiteboard"
      || node.id === NEXTJS_ROOT_ID
      || node.data.kind === "ring"
    ) return node;

    const depth = getTreeDepth(node, originalNodesById);
    const treeParentId = node.data.treeParentId;
    const treeParent = treeParentId ? originalNodesById.get(treeParentId) : undefined;
    const isNestedInFolder = Boolean(
      treeParent
      && treeParent.id !== NEXTJS_ROOT_ID
      && treeParent.type === "whiteboard"
      && treeParent.data.kind === "folder",
    );
    const snap = snapToDepthColumn(getAbsolutePosition(node, originalNodesById).x);
    const nestedFolderX = isNestedInFolder && treeParent?.type === "whiteboard"
      ? getAbsolutePosition(treeParent, originalNodesById).x + NEXTJS_DEPTH_LANE_STEP
      : getDepthColumnX(depth);
    const nextX = node.parentId || ringGroupIds.has(node.id)
      ? node.position.x
      : isNestedInFolder
        ? nestedFolderX
        : Math.max(NEXTJS_MIN_NODE_X, snap.x);

    return {
      ...node,
      style: { ...node.style, width: NEXTJS_NODE_WIDTH, height: NEXTJS_NODE_HEIGHT },
      position: {
        x: nextX,
        y: node.parentId ? node.position.y : Math.max(node.position.y, NEXTJS_MIN_NODE_Y),
      },
      data: {
        ...node.data,
        depth,
      },
    };
  });

  const nodesById = new Map(positionedNodes.map((node) => [node.id, node]));
  const projectNodes = positionedNodes.filter(
    (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
      node.type === "whiteboard"
      && node.id !== NEXTJS_ROOT_ID
      && node.data.kind !== "ring",
  );

  const lowestPoint = projectNodes.reduce((lowest, node) => {
    const absoluteY = getAbsoluteY(node, nodesById);
    return Math.max(lowest, absoluteY + getNodeHeight(node));
  }, NEXTJS_SPINE_Y + DEFAULT_SPINE_HEIGHT - 120);
  const spineHeight = Math.max(
    DEFAULT_SPINE_HEIGHT,
    lowestPoint + 120 - NEXTJS_SPINE_Y,
  );

  const attachmentHandles = projectNodes.map((node) => {
    const centerY = getAbsoluteY(node, nodesById) + getNodeHeight(node) / 2;
    return {
      id: "node-" + node.id,
      side: "right" as const,
      top: Math.max(1, Math.min(99, ((centerY - NEXTJS_SPINE_Y) / spineHeight) * 100)),
      type: "source" as const,
      kind: "attachment" as const,
    };
  });

  // Separate source and target handles make the whole vertical line easy to grab.
  const freeHandles: WhiteboardSpineData["handles"] = [];
  const freeHandleCount = Math.max(2, Math.floor(spineHeight / FREE_HANDLE_SPACING));
  for (let index = 1; index < freeHandleCount; index += 1) {
    const top = (index / freeHandleCount) * 100;
    freeHandles.push(
      {
        id: "free-source-" + index,
        side: "right",
        top: Math.max(1, top - 0.6),
        type: "source",
        kind: "free",
      },
      {
        id: "free-target-" + index,
        side: "right",
        top: Math.min(99, top + 0.6),
        type: "target",
        kind: "free",
      },
    );
  }

  const nextNodes = positionedNodes.map((node) => {
    if (node.id !== NEXTJS_SPINE_ID || node.type !== "spine") return node;
    return {
      ...node,
      style: { ...node.style, width: 12, height: spineHeight },
      data: {
        ...node.data,
        handles: [...attachmentHandles, ...freeHandles],
      },
    };
  });

  const validNodeIds = new Set(nextNodes.map((node) => node.id));
  const userEdges = snapshot.edges
    .filter((edge) =>
      !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment
      && validNodeIds.has(edge.source)
      && validNodeIds.has(edge.target),
    )
    .map((edge) => ({
      ...edge,
      type: "rubberBand",
      style: {
        ...edge.style,
        stroke: (edge.data as { stroke?: string } | undefined)?.stroke ?? "#67e8f9",
        strokeWidth: 3,
      },
    }));
  const attachmentEdges: Edge[] = projectNodes.map((node) => ({
    id: "starter-attachment-" + node.id,
    source: NEXTJS_SPINE_ID,
    sourceHandle: "node-" + node.id,
    target: node.id,
    targetHandle: "target-left-50",
    type: "rubberBand",
    selectable: false,
    focusable: false,
    data: { starterAttachment: true, stroke: "#38bdf8" },
    style: { stroke: "#38bdf8", strokeWidth: 2.6, opacity: 0.9 },
  }));

  return {
    ...snapshot,
    nodes: nextNodes,
    edges: [...userEdges, ...attachmentEdges],
    templateVersion: 5,
  };
}

export function createNextJsBoard(): WhiteboardBoardSnapshot {
  const nodes: WhiteboardFlowNode[] = [
    {
      id: NEXTJS_ROOT_ID,
      type: "whiteboard",
      position: { x: 736, y: 28 },
      style: { width: 132, height: 132 },
      data: {
        title: "Next.js App",
        subtitle: "Rename your project",
        description: "",
        kind: "root",
        depth: 0,
      },
      draggable: false,
      deletable: false,
    },
    {
      id: NEXTJS_SPINE_ID,
      type: "spine",
      position: { x: NEXTJS_SPINE_X, y: NEXTJS_SPINE_Y },
      style: { width: 12, height: DEFAULT_SPINE_HEIGHT },
      data: {
        title: "Next.js project root directory",
        hasRootTarget: false,
        handles: [],
      },
      draggable: false,
      selectable: false,
      connectable: true,
      deletable: false,
    },
    ...STARTER_BLOCKS.map(createStarterCard),
  ];

  return syncNextJsSpine({
    nodes,
    edges: [],
    templateVersion: 5,
  });
}
