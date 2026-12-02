// ============================================================================
// WB-GRAPH-STORE
// Keeps both boards in one place so the canvas, tree, and toolbox stay in sync.
// Grouping moves selected blocks into a real parent container, not a fake frame.
// ============================================================================
import { addEdge, applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import type {
  Connection,
  EdgeChange,
  NodeChange,
} from "@xyflow/react";
import { create } from "zustand";
import { temporal } from "zundo";

import { createNextJsBoard } from "../../../node-system/nextjs-board.preset";
import type {
  WhiteboardBoardCollection,
  WhiteboardBoardSnapshot,
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardNodeKind,
} from "../../../node-system/node.types";

function createEmptyBoard(): WhiteboardBoardSnapshot {
  return { nodes: [], edges: [] };
}

function createInitialBoards(): WhiteboardBoardCollection {
  return {
    universal: createEmptyBoard(),
    nextjs: createNextJsBoard(),
  };
}

interface WhiteboardStore {
  boards: WhiteboardBoardCollection;
  updateNodes: (
    mode: WhiteboardMode,
    changes: NodeChange<WhiteboardFlowNode>[],
  ) => void;
  updateEdges: (mode: WhiteboardMode, changes: EdgeChange[]) => void;
  addNode: (
    mode: WhiteboardMode,
    kind: WhiteboardNodeKind,
    position: { x: number; y: number },
  ) => string;
  connectNodes: (mode: WhiteboardMode, connection: Connection) => void;
  updateNodeData: (
    mode: WhiteboardMode,
    id: string,
    patch: Partial<WhiteboardNodeData>,
  ) => void;
  groupSelectedNodes: (mode: WhiteboardMode, ids: string[]) => string | null;
  removeNode: (mode: WhiteboardMode, id: string) => void;
  replaceBoards: (boards: Partial<WhiteboardBoardCollection>) => void;
  resetBoard: (mode: WhiteboardMode) => void;
}

function createNodeTitle(kind: WhiteboardNodeKind): string {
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
  };

  return titles[kind];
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

function getNodeSize(node: WhiteboardFlowNode): { width: number; height: number } {
  const style = node.style ?? {};
  const width = node.width ?? (Number(style.width) || 160);
  const height = node.height ?? (Number(style.height) || 72);
  return { width, height };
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

/** SA-WB-GROUP-SELECTED-BLOCKS — wraps a multi-selection while keeping every block in place. */
function createContainerForSelection(
  board: WhiteboardBoardSnapshot,
  selectedIds: string[],
): { nodes: WhiteboardFlowNode[]; id: string } | null {
  const selectedIdSet = new Set(selectedIds);
  const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
  const selectedNodes = board.nodes.filter((node) =>
    selectedIdSet.has(node.id)
    && node.type === "whiteboard"
    && (node.data as WhiteboardNodeData).kind !== "root",
  );

  // If a selected container already holds a selected child, move the container only.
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
    position: getAbsolutePosition(node, nodesById),
    size: getNodeSize(node),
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
  const sharedParent = sharedParentId ? nodesById.get(sharedParentId) : undefined;
  const sharedParentAbsolute = sharedParent
    ? getAbsolutePosition(sharedParent, nodesById)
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

export const useWhiteboardStore = create<WhiteboardStore>()(
  temporal(
    (set, get) => ({
      boards: createInitialBoards(),

      updateNodes: (mode, changes) => {
        const board = get().boards[mode];
        const removedIds = new Set(
          changes.filter((change) => change.type === "remove").map((change) => change.id),
        );
        const nodesById = new Map(board.nodes.map((node) => [node.id, node]));

        // Deleting a container unwraps its children instead of deleting their work.
        const safeNodes = board.nodes.map((node) => {
          if (!node.parentId || !removedIds.has(node.parentId)) return node;
          const removedParent = nodesById.get(node.parentId);
          if (!removedParent) return node;

          const absolute = getAbsolutePosition(node, nodesById);
          const nextParentId = removedParent.parentId;
          const nextParent = nextParentId ? nodesById.get(nextParentId) : undefined;
          const nextParentAbsolute = nextParent
            ? getAbsolutePosition(nextParent, nodesById)
            : { x: 0, y: 0 };

          return {
            ...node,
            position: {
              x: absolute.x - nextParentAbsolute.x,
              y: absolute.y - nextParentAbsolute.y,
            },
            parentId: nextParentId,
            extent: nextParentId ? "parent" as const : undefined,
          };
        });

        const nodes = applyNodeChanges(changes, safeNodes);
        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: { ...state.boards[mode], nodes },
          },
        }));
      },

      updateEdges: (mode, changes) => {
        const board = get().boards[mode];
        const edges = applyEdgeChanges(changes, board.edges);

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: { ...state.boards[mode], edges },
          },
        }));
      },

      addNode: (mode, kind, position) => {
        const id = globalThis.crypto.randomUUID();
        const node: WhiteboardFlowNode = {
          id,
          type: "whiteboard",
          position,
          data: {
            title: createNodeTitle(kind),
            subtitle: "",
            description: "",
            kind,
          },
        };

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: {
              ...state.boards[mode],
              nodes: [
                ...state.boards[mode].nodes.map((existingNode) => ({
                  ...existingNode,
                  selected: false,
                })),
                { ...node, selected: true },
              ],
            },
          },
        }));

        return id;
      },

      connectNodes: (mode, connection) => {
        const board = get().boards[mode];
        const edges = addEdge(
          {
            ...connection,
            type: "smoothstep",
            animated: true,
            data: { role: "public" },
            style: { stroke: "#94a3b8", strokeWidth: 2 },
          },
          board.edges,
        );

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: { ...state.boards[mode], edges },
          },
        }));
      },

      updateNodeData: (mode, id, patch) => {
        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: {
              ...state.boards[mode],
              nodes: state.boards[mode].nodes.map((node) => {
                if (node.id !== id || node.type !== "whiteboard") return node;

                return {
                  ...node,
                  data: { ...node.data, ...patch },
                } as WhiteboardFlowNode;
              }),
            },
          },
        }));
      },

      groupSelectedNodes: (mode, ids) => {
        const result = createContainerForSelection(get().boards[mode], ids);
        if (!result) return null;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: { ...state.boards[mode], nodes: result.nodes },
          },
        }));

        return result.id;
      },

      removeNode: (mode, id) => {
        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: {
              nodes: state.boards[mode].nodes.filter((node) => node.id !== id),
              edges: state.boards[mode].edges.filter(
                (edge) => edge.source !== id && edge.target !== id,
              ),
            },
          },
        }));
      },

      replaceBoards: (boards) => {
        set((state) => ({
          boards: {
            universal: boards.universal ?? state.boards.universal,
            nextjs: boards.nextjs ?? state.boards.nextjs,
          },
        }));
      },

      resetBoard: (mode) => {
        const freshBoard = createInitialBoards()[mode];

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: freshBoard,
          },
        }));
      },
    }),
    {
      partialize: (state) => ({ boards: state.boards }),
      limit: 100,
    },
  ),
);
