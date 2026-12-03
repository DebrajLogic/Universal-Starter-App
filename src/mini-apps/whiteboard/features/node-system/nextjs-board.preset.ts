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
  WhiteboardEdgeAnchor,
} from "./node.types";

export const NEXTJS_SPINE_ID = "application-spine";
export const NEXTJS_ROOT_ID = "application-root";
export const NEXTJS_SPINE_X = 796;
export const NEXTJS_SPINE_Y = 160;
export const NEXTJS_SPINE_CENTER_X = NEXTJS_SPINE_X + 6;
export const NEXTJS_SPACER_WIDTH = 44;
export const NEXTJS_SPACER_X = NEXTJS_SPINE_CENTER_X - NEXTJS_SPACER_WIDTH / 2;
export const NEXTJS_MIN_NODE_X = 1000;
export const NEXTJS_MIN_NODE_Y = 220;

// Each lane is wide enough for a compact module pill and a little breathing room.
export const NEXTJS_DEPTH_LANE_BASE_X = 700;
export const NEXTJS_DEPTH_LANE_STEP = 280;
export const NEXTJS_DEPTH_LANE_WIDTH = 260;
export const NEXTJS_DEPTH_ONE_NODE_X = 1000;
export const NEXTJS_DEPTH_SNAP_DISTANCE = 92;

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

const NEXTJS_NODE_WIDTH = 210;
const NEXTJS_NODE_HEIGHT = 44;
const DEFAULT_SPINE_HEIGHT = 1010;

interface StarterBlock {
  id: string;
  title: string;
  subtitle: string;
  kind: WhiteboardNodeData["kind"];
  row: number;
  depth: number;
  parentId: string;
}

// These folders follow the project's navigation-driven /views, /features,
// and /shared rules. Build output and installed packages stay off the board.
const STARTER_BLOCKS: StarterBlock[] = [
  {
    id: "starter-src",
    title: "src/",
    subtitle: "Application source",
    kind: "folder",
    row: 0,
    depth: 1,
    parentId: NEXTJS_ROOT_ID,
  },
  {
    id: "starter-public",
    title: "public/",
    subtitle: "Static assets",
    kind: "folder",
    row: 1,
    depth: 1,
    parentId: NEXTJS_ROOT_ID,
  },
  {
    id: "starter-package",
    title: "package.json",
    subtitle: "Scripts and dependencies",
    kind: "page",
    row: 2,
    depth: 1,
    parentId: NEXTJS_ROOT_ID,
  },
  {
    id: "starter-tsconfig",
    title: "tsconfig.json",
    subtitle: "TypeScript settings",
    kind: "page",
    row: 3,
    depth: 1,
    parentId: NEXTJS_ROOT_ID,
  },
  {
    id: "starter-next-config",
    title: "next.config.ts",
    subtitle: "Next.js settings",
    kind: "page",
    row: 4,
    depth: 1,
    parentId: NEXTJS_ROOT_ID,
  },
  {
    id: "starter-app",
    title: "app/",
    subtitle: "Routes and layouts",
    kind: "folder",
    row: 0,
    depth: 2,
    parentId: "starter-src",
  },
  {
    id: "starter-components",
    title: "components/",
    subtitle: "Reusable interface pieces",
    kind: "folder",
    row: 1,
    depth: 2,
    parentId: "starter-src",
  },
  {
    id: "starter-views",
    title: "views/",
    subtitle: "Screens and navigation tabs",
    kind: "folder",
    row: 2,
    depth: 2,
    parentId: "starter-src",
  },
  {
    id: "starter-features",
    title: "features/",
    subtitle: "Actions and workflows",
    kind: "folder",
    row: 3,
    depth: 2,
    parentId: "starter-src",
  },
  {
    id: "starter-shared",
    title: "shared/",
    subtitle: "Reusable building blocks",
    kind: "folder",
    row: 4,
    depth: 2,
    parentId: "starter-src",
  },
  {
    id: "starter-ui",
    title: "ui/",
    subtitle: "Shared interface primitives",
    kind: "folder",
    row: 0,
    depth: 3,
    parentId: "starter-shared",
  },
];

function createStarterCard(block: StarterBlock): WhiteboardFlowNode {
  return {
    id: block.id,
    type: "whiteboard",
    position: {
      x: getDepthColumnX(block.depth),
      y: 230 + block.row * 68,
    },
    style: {
      width: NEXTJS_NODE_WIDTH,
      height: block.kind === "folder" ? 34 : NEXTJS_NODE_HEIGHT,
    },
    data: {
      title: block.title,
      subtitle: block.subtitle,
      description: "",
      kind: block.kind,
      starter: true,
      treeParentId: block.parentId,
      depth: block.depth,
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
      && targetNode?.type === "whiteboard"
      && targetNode.id !== NEXTJS_ROOT_ID
    ) {
      ringGroupIds.add(targetNode?.id ?? "");
    }
    if (
      targetNode?.type === "whiteboard"
      && targetNode.data.kind === "ring"
      && sourceNode?.type === "whiteboard"
      && sourceNode.id !== NEXTJS_ROOT_ID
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
    if (node.type !== "whiteboard" || node.id === NEXTJS_ROOT_ID) return node;

    // Old saved rings become slim spacers fitted to the root's vertical line.
    if (node.data.kind === "ring") {
      return {
        ...node,
        position: { ...node.position, x: NEXTJS_SPACER_X },
        style: { ...node.style, width: NEXTJS_SPACER_WIDTH, height: 20 },
        data: { ...node.data, title: "Parked group" },
      };
    }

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
      style: {
        ...node.style,
        width: NEXTJS_NODE_WIDTH,
        height: node.data.kind === "folder" ? 34 : NEXTJS_NODE_HEIGHT,
      },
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

  const lowestPoint = positionedNodes.reduce((lowest, node) => {
    if (node.type !== "whiteboard" || node.id === NEXTJS_ROOT_ID) return lowest;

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
      type: "target" as const,
      kind: "attachment" as const,
    };
  });

  const nextNodes = positionedNodes.map((node) => {
    if (node.id !== NEXTJS_SPINE_ID || node.type !== "spine") return node;
    return {
      ...node,
      style: { ...node.style, width: 12, height: spineHeight },
      zIndex: 5,
      data: {
        ...node.data,
        handles: attachmentHandles,
      },
    };
  });

  const validNodeIds = new Set(nextNodes.map((node) => node.id));
  const userEdges = snapshot.edges
    .filter((edge) => {
      const isStarterAttachment = (
        edge.data as { starterAttachment?: boolean } | undefined
      )?.starterAttachment;
      return !isStarterAttachment
        && validNodeIds.has(edge.source)
        && validNodeIds.has(edge.target);
    })
    .map((edge) => {
      const originalSource = originalNodesById.get(edge.source);
      const originalTarget = originalNodesById.get(edge.target);
      const originalData = edge.data as {
        stroke?: string;
        anchors?: { source?: WhiteboardEdgeAnchor; target?: WhiteboardEdgeAnchor };
      } | undefined;
      const sourceIsReceiver = originalSource?.type === "spine"
        || (originalSource?.type === "whiteboard" && originalSource.data.kind === "ring");

      // Old boards may store receiver-first wires. Flip them so receivers only accept.
      const normalizedEdge = sourceIsReceiver && originalTarget?.type === "whiteboard" && originalTarget.data.kind !== "ring"
        ? {
            ...edge,
            source: edge.target,
            sourceHandle: edge.targetHandle ?? "free-left",
            target: edge.source,
            targetHandle: originalSource?.type === "spine"
              ? "spine-target-" + (originalData?.anchors?.source?.side ?? "right")
              : "target-free-" + (originalData?.anchors?.source?.side ?? "right"),
            data: {
              ...(originalData ?? {}),
              ...(originalData?.anchors
                ? {
                    anchors: {
                      source: originalData.anchors.target,
                      target: originalData.anchors.source,
                    },
                  }
                : {}),
            },
          }
        : edge;

      return {
        ...normalizedEdge,
        type: normalizedEdge.type ?? "rubberBand",
        style: {
          ...normalizedEdge.style,
          stroke: (normalizedEdge.data as { stroke?: string } | undefined)?.stroke
            ?? (typeof normalizedEdge.style?.stroke === "string"
              ? normalizedEdge.style.stroke
              : "#67e8f9"),
          strokeWidth: normalizedEdge.style?.strokeWidth ?? 3,
        },
      };
    });
  const nodesWithUserSpineWire = new Set(
    userEdges
      .filter((edge) => edge.target === NEXTJS_SPINE_ID)
      .map((edge) => edge.source),
  );
  const attachmentEdges: Edge[] = projectNodes
    .filter((node) => !nodesWithUserSpineWire.has(node.id))
    .map((node) => ({
    id: "starter-attachment-" + node.id,
    source: node.id,
    sourceHandle: "free-left",
    target: NEXTJS_SPINE_ID,
    targetHandle: "node-" + node.id,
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
    templateVersion: 6,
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
        title: "Next.js Application",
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
      zIndex: 5,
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
    templateVersion: 6,
  });
}
