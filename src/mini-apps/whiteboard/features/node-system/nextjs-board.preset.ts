// ============================================================================
// SA-NEXTJS-WHITEBOARD-STARTER-TEMPLATE
// Gives every project item a clear branch from one vertical root directory.
// A gentle rightward layout keeps the file map readable as it grows.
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
const NEXTJS_MIN_NODE_Y = 220;
const NEXTJS_NODE_WIDTH = 210;
const NEXTJS_NODE_HEIGHT = 34;
const DEFAULT_SPINE_HEIGHT = 1010;
const FREE_HANDLE_SPACING = 34;

interface StarterBlock {
  id: string;
  title: string;
  subtitle: string;
  kind: WhiteboardNodeData["kind"];
  row: number;
}

// These familiar project folders get a tone; unknown folder names stay neutral.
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
    },
    draggable: true,
    deletable: true,
  };
}

function getAbsoluteY(
  node: WhiteboardFlowNode,
  nodesById: Map<string, WhiteboardFlowNode>,
): number {
  let y = node.position.y;
  let parentId = node.parentId;
  const visited = new Set<string>();

  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = nodesById.get(parentId);
    if (!parent) break;
    y += parent.position.y;
    parentId = parent.parentId;
  }

  return y;
}

function getNodeHeight(node: WhiteboardFlowNode): number {
  return node.height ?? (Number(node.style?.height) || NEXTJS_NODE_HEIGHT);
}

/** SA-WB-NEXTJS-SPINE-SYNC — keeps every project block wired to the vertical root line. */
export function syncNextJsSpine(
  snapshot: WhiteboardBoardSnapshot,
): WhiteboardBoardSnapshot {
  const originalSpine = snapshot.nodes.find(
    (node) => node.id === NEXTJS_SPINE_ID && node.type === "spine",
  );
  if (!originalSpine || originalSpine.type !== "spine") return snapshot;

  // Keep top-level project blocks on the right; nested blocks stay inside their group.
  const positionedNodes = snapshot.nodes.map((node) => {
    if (
      node.type !== "whiteboard"
      || node.id === NEXTJS_ROOT_ID
      || node.parentId
    ) return node;

    return {
      ...node,
      position: {
        x: Math.max(node.position.x, NEXTJS_MIN_NODE_X),
        y: Math.max(node.position.y, NEXTJS_MIN_NODE_Y),
      },
    };
  });

  const nodesById = new Map(positionedNodes.map((node) => [node.id, node]));
  const projectNodes = positionedNodes.filter(
    (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
      node.type === "whiteboard" && node.id !== NEXTJS_ROOT_ID,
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

  // Small, paired handles make any point on the line a valid connection point.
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
  const userEdges = snapshot.edges.filter(
    (edge) =>
      !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment
      && validNodeIds.has(edge.source)
      && validNodeIds.has(edge.target),
  );
  const attachmentEdges: Edge[] = projectNodes.map((node) => ({
    id: "starter-attachment-" + node.id,
    source: NEXTJS_SPINE_ID,
    sourceHandle: "node-" + node.id,
    target: node.id,
    targetHandle: "target-left",
    type: "smoothstep",
    data: { starterAttachment: true },
    style: { stroke: "#94a3b8", strokeWidth: 1.6, opacity: 0.58 },
  }));

  return {
    ...snapshot,
    nodes: nextNodes,
    edges: [...userEdges, ...attachmentEdges],
    templateVersion: 3,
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
    templateVersion: 3,
  });
}
