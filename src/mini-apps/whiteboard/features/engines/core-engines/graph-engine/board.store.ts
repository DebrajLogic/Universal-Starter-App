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

import {
  createNextJsBoard,
  NEXTJS_MIN_NODE_X,
  NEXTJS_MIN_NODE_Y,
  syncNextJsSpine,
  getDepthColumnX,
  snapToDepthColumn,
  NEXTJS_ROOT_ID,
} from "../../../node-system/nextjs-board.preset";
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
  /** Pushes nearby siblings away while a long-press drag moves through a lane. */
  pushNextJsLaneNeighbors: (id: string) => void;
  /** Saves the final depth and optional folder parent after a block is dropped. */
  finishNextJsNodeDrag: (id: string) => void;
  /** Moves every folder child with its parent while the parent is being dragged. */
  moveNextJsTreeChildren: (id: string, delta: { x: number; y: number }) => void;
}

const WIRE_COLORS: Record<WhiteboardNodeKind, string> = {
  root: "#67e8f9",
  section: "#a5b4fc",
  note: "#fbbf24",
  folder: "#38bdf8",
  page: "#c4b5fd",
  component: "#f0abfc",
  api: "#34d399",
  database: "#fb923c",
  route: "#22d3ee",
  view: "#a78bfa",
  feature: "#e879f9",
  engine: "#4ade80",
  shared: "#facc15",
  container: "#67e8f9",
};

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

function pushLaneNeighbors(
  board: WhiteboardBoardSnapshot,
  draggedId: string,
): WhiteboardBoardSnapshot {
  const dragged = board.nodes.find(
    (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
      node.id === draggedId && node.type === "whiteboard",
  );
  if (!dragged || dragged.data.kind === "root") return board;

  const draggedDepth = dragged.data.depth ?? snapToDepthColumn(dragged.position.x).depth;
  const gap = 22;
  const getHeight = (node: WhiteboardFlowNode) => getNodeSize(node).height;
  const siblings = board.nodes.filter((node) =>
    node.type === "whiteboard"
    && node.id !== draggedId
    && node.data.kind !== "root"
    && !node.parentId
    && (node.data.depth ?? 1) === draggedDepth,
  );
  const above = siblings
    .filter((node) => node.position.y < dragged.position.y)
    .sort((a, b) => b.position.y - a.position.y);
  const below = siblings
    .filter((node) => node.position.y >= dragged.position.y)
    .sort((a, b) => a.position.y - b.position.y);
  const nextYById = new Map<string, number>();

  // Make room above the dragged block without changing the order of its neighbors.
  let upperEdge = dragged.position.y - gap;
  above.forEach((node) => {
    const nextY = Math.min(node.position.y, upperEdge - getHeight(node));
    if (nextY !== node.position.y) nextYById.set(node.id, nextY);
    upperEdge = nextY - gap;
  });

  // Make room below it; each block only moves when the gap is too small.
  let lowerEdge = dragged.position.y + getHeight(dragged) + gap;
  below.forEach((node) => {
    const nextY = Math.max(node.position.y, lowerEdge);
    if (nextY !== node.position.y) nextYById.set(node.id, nextY);
    lowerEdge = nextY + getHeight(node) + gap;
  });

  if (nextYById.size === 0) return board;

  return {
    ...board,
    nodes: board.nodes.map((node) => {
      const nextY = nextYById.get(node.id);
      return nextY === undefined
        ? node
        : { ...node, position: { ...node.position, y: nextY } };
    }),
  };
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
        const nextBoard = mode === "nextjs"
          ? syncNextJsSpine({ ...board, nodes })
          : { ...board, nodes };

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: nextBoard,
          },
        }));
      },

      updateEdges: (mode, changes) => {
        const board = get().boards[mode];
        const edges = applyEdgeChanges(changes, board.edges);
        const nextBoard = mode === "nextjs"
          ? syncNextJsSpine({ ...board, edges })
          : { ...board, edges };

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: nextBoard,
          },
        }));
      },

      addNode: (mode, kind, position) => {
        const board = get().boards[mode];
        const id = globalThis.crypto.randomUUID();
        const node: WhiteboardFlowNode = {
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
            title: createNodeTitle(kind),
            subtitle: "",
            description: "",
            kind,
          },
        };

        const nextBoard = {
          ...board,
          nodes: [
            ...board.nodes.map((existingNode) => ({
              ...existingNode,
              selected: false,
            })),
            { ...node, selected: true },
          ],
        };
        const syncedBoard = mode === "nextjs"
          ? syncNextJsSpine(nextBoard)
          : nextBoard;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: syncedBoard,
          },
        }));

        return id;
      },

      connectNodes: (mode, connection) => {
        const board = get().boards[mode];
        const source = board.nodes.find((node) => node.id === connection.source);
        const sourceKind = source?.type === "whiteboard"
          ? source.data.kind
          : "root";
        const stroke = WIRE_COLORS[sourceKind] ?? "#67e8f9";
        const edges = addEdge(
          {
            ...connection,
            type: "default",
            animated: false,
            selectable: true,
            focusable: true,
            interactionWidth: 24,
            data: { role: "public", stroke },
            style: { stroke, strokeWidth: 3, strokeOpacity: 0.96 },
          },
          board.edges,
        );
        const nextBoard = mode === "nextjs"
          ? syncNextJsSpine({ ...board, edges })
          : { ...board, edges };

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: nextBoard,
          },
        }));
      },

      updateNodeData: (mode, id, patch) => {
        const nextBoard = {
          ...get().boards[mode],
          nodes: get().boards[mode].nodes.map((node) => {
            if (node.id !== id || node.type !== "whiteboard") return node;

            return {
              ...node,
              data: { ...node.data, ...patch },
            } as WhiteboardFlowNode;
          }),
        };
        const syncedBoard = mode === "nextjs"
          ? syncNextJsSpine(nextBoard)
          : nextBoard;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: syncedBoard,
          },
        }));
      },

      groupSelectedNodes: (mode, ids) => {
        const result = createContainerForSelection(get().boards[mode], ids);
        if (!result) return null;

        const nextBoard = { ...get().boards[mode], nodes: result.nodes };
        const syncedBoard = mode === "nextjs"
          ? syncNextJsSpine(nextBoard)
          : nextBoard;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: syncedBoard,
          },
        }));

        return result.id;
      },

      removeNode: (mode, id) => {
        const board = get().boards[mode];
        const nextBoard = {
          nodes: board.nodes.filter((node) => node.id !== id),
          edges: board.edges.filter((edge) => edge.source !== id && edge.target !== id),
        };
        const syncedBoard = mode === "nextjs"
          ? syncNextJsSpine(nextBoard)
          : nextBoard;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: syncedBoard,
          },
        }));
      },

      replaceBoards: (boards) => {
        set((state) => ({
          boards: {
            universal: boards.universal ?? state.boards.universal,
            nextjs: syncNextJsSpine(boards.nextjs ?? state.boards.nextjs),
          },
        }));
      },

      pushNextJsLaneNeighbors: (id) => {
        const board = get().boards.nextjs;
        const nextBoard = syncNextJsSpine(pushLaneNeighbors(board, id));
        set((state) => ({
          boards: {
            ...state.boards,
            nextjs: nextBoard,
          },
        }));
      },

      moveNextJsTreeChildren: (id, delta) => {
        const board = get().boards.nextjs;
        const descendants = new Set<string>();
        const pending = [id];

        while (pending.length) {
          const parentId = pending.pop();
          if (!parentId) continue;

          board.nodes.forEach((node) => {
            if (
              node.type === "whiteboard"
              && node.data.treeParentId === parentId
              && !descendants.has(node.id)
            ) {
              descendants.add(node.id);
              pending.push(node.id);
            }
          });
        }

        if (!descendants.size) return;

        const nextBoard = syncNextJsSpine({
          ...board,
          nodes: board.nodes.map((node) => {
            if (!descendants.has(node.id)) return node;
            return {
              ...node,
              position: {
                x: node.position.x + delta.x,
                y: node.position.y + delta.y,
              },
            };
          }),
        });

        set((state) => ({
          boards: {
            ...state.boards,
            nextjs: nextBoard,
          },
        }));
      },

      finishNextJsNodeDrag: (id) => {
        const board = get().boards.nextjs;
        const dragged = board.nodes.find(
          (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
            node.id === id && node.type === "whiteboard",
        );
        if (!dragged || dragged.data.kind === "root") return;

        const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
        const draggedSize = getNodeSize(dragged);
        const draggedCenterY = dragged.position.y + draggedSize.height / 2;
        const draggedX = getAbsolutePosition(dragged, nodesById).x;
        const folderCandidates = board.nodes.filter((candidate) => {
          if (
            candidate.type !== "whiteboard"
            || candidate.id === id
            || candidate.data.kind !== "folder"
          ) return false;

          // A folder can own a child when the drop lands beside its bar on the same row.
          let ancestorId = candidate.data.treeParentId;
          const visited = new Set<string>();
          while (ancestorId && !visited.has(ancestorId)) {
            if (ancestorId === id) return false;
            visited.add(ancestorId);
            ancestorId = nodesById.get(ancestorId)?.type === "whiteboard"
              ? (nodesById.get(ancestorId) as Extract<WhiteboardFlowNode, { type: "whiteboard" }>).data.treeParentId
              : undefined;
          }

          const folderPosition = getAbsolutePosition(candidate, nodesById);
          const folderSize = getNodeSize(candidate);
          const verticalHit = Math.abs(
            draggedCenterY - (folderPosition.y + folderSize.height / 2),
          ) <= folderSize.height / 2 + 30;
          const horizontalHit = draggedX >= folderPosition.x - 24
            && draggedX <= folderPosition.x + folderSize.width + 190;
          return verticalHit && horizontalHit;
        }).sort((a, b) => {
          const aPosition = getAbsolutePosition(a, nodesById);
          const bPosition = getAbsolutePosition(b, nodesById);
          return Math.abs(draggedCenterY - aPosition.y) - Math.abs(draggedCenterY - bPosition.y);
        });

        const parentFolder = folderCandidates[0];
        const nextNodes = board.nodes.map((node) => {
          if (node.id !== id || node.type !== "whiteboard") return node;

          if (parentFolder && parentFolder.type === "whiteboard") {
            const depth = (parentFolder.data.depth ?? snapToDepthColumn(parentFolder.position.x).depth) + 1;
            return {
              ...node,
              position: {
                ...node.position,
                x: node.parentId ? node.position.x : getDepthColumnX(depth),
              },
              data: {
                ...node.data,
                treeParentId: parentFolder.id,
                depth,
              },
            };
          }

          const snap = snapToDepthColumn(draggedX);
          return {
            ...node,
            position: {
              ...node.position,
              x: node.parentId ? node.position.x : Math.max(NEXTJS_MIN_NODE_X, snap.x),
            },
            data: {
              ...node.data,
              treeParentId: NEXTJS_ROOT_ID,
              depth: snap.depth,
            },
          };
        });

        const nextDragged = nextNodes.find(
          (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
            node.id === id && node.type === "whiteboard",
        );
        const siblingRows = nextNodes.filter((node) =>
          node.type === "whiteboard"
          && node.id !== id
          && node.data.kind !== "root"
          && node.data.depth === nextDragged?.data.depth,
        );
        const closestRow = siblingRows
          .map((node) => node.position.y)
          .sort((a, b) =>
            Math.abs(a - (nextDragged?.position.y ?? 0))
            - Math.abs(b - (nextDragged?.position.y ?? 0)),
          )[0];
        const alignedNodes = nextNodes.map((node) =>
          node.id === id
          && node.type === "whiteboard"
          && closestRow !== undefined
          && Math.abs(node.position.y - closestRow) <= 24
            ? { ...node, position: { ...node.position, y: closestRow } }
            : node,
        );
        const nextBoard = syncNextJsSpine(pushLaneNeighbors({
          ...board,
          nodes: alignedNodes,
        }, id));

        set((state) => ({
          boards: {
            ...state.boards,
            nextjs: nextBoard,
          },
        }));
      },

      resetBoard: (mode) => {
        const freshBoard = createInitialBoards()[mode];
        const nextBoard = mode === "nextjs"
          ? syncNextJsSpine(freshBoard)
          : freshBoard;

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: nextBoard,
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
