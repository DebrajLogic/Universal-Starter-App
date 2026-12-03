// ============================================================================
// WB-GRAPH-STORE
// Keeps both boards in one place so the canvas, tree, and toolbox stay in sync.
// Grouping moves selected blocks into a real parent container, not a fake frame.
// ============================================================================
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  reconnectEdge as reconnectFlowEdge,
} from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
} from "@xyflow/react";
import { create } from "zustand";
import { temporal } from "zundo";

import {
  createNextJsBoard,
  NEXTJS_MIN_NODE_X,
  NEXTJS_MIN_NODE_Y,
  getDepthColumnX,
  snapToDepthColumn,
  NEXTJS_ROOT_ID,
  NEXTJS_SPACER_X,
} from "../../../node-system/nextjs-board.preset";
import { syncWhiteboardGraph } from "../../graph-sync/graph-sync.engine";
import { canCreateWhiteboardWire } from "../../connection-engine/wire-gatekeeper.engine";
import type {
  WhiteboardBoardCollection,
  WhiteboardBoardSnapshot,
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardNodeKind,
  WhiteboardEdgeAnchors,
} from "../../../node-system/node.types";
import {
  DEFAULT_WHITEBOARD_WIRE_TYPE,
  getWhiteboardWireStyle,
  STRUCTURE_WIRE_DROP,
} from "../../../wire-system/wire.config";
import type { WhiteboardWireType } from "../../../wire-system/wire.types";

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
  connectNodes: (
    mode: WhiteboardMode,
    connection: Connection,
    anchors?: WhiteboardEdgeAnchors,
    wireType?: WhiteboardWireType,
  ) => void;
  reconnectWire: (mode: WhiteboardMode, oldEdge: Edge, connection: Connection) => void;
  addRing: (mode: WhiteboardMode) => void;
  moveRingConnectedNodes: (mode: WhiteboardMode, id: string, delta: { x: number; y: number }) => void;
  updateNodeData: (
    mode: WhiteboardMode,
    id: string,
    patch: Partial<WhiteboardNodeData>,
  ) => void;
  groupSelectedNodes: (mode: WhiteboardMode, ids: string[]) => string | null;
  removeNode: (mode: WhiteboardMode, id: string) => void;
  replaceBoards: (boards: Partial<WhiteboardBoardCollection>) => void;
  resetBoard: (mode: WhiteboardMode) => void;
  /** Saves the final depth and optional folder parent after a block is dropped. */
  finishNextJsNodeDrag: (id: string) => void;
  /** Moves every folder child with its parent while the parent is being dragged. */
  moveNextJsTreeChildren: (id: string, delta: { x: number; y: number }) => void;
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
    ring: "Parked group",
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

/** SA-WB-STRUCTURE-CHILD-POSITION — aligns the child with the short wire drop. */
function moveStructureChildToWireLevel(
  board: WhiteboardBoardSnapshot,
  sourceNode: Extract<WhiteboardFlowNode, { type: "whiteboard" }>,
  targetNode: Extract<WhiteboardFlowNode, { type: "whiteboard" }>,
): WhiteboardFlowNode[] {
  const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
  const sourcePosition = getAbsolutePosition(sourceNode, nodesById);
  const sourceSize = getNodeSize(sourceNode);
  const targetPosition = getAbsolutePosition(targetNode, nodesById);
  const targetSize = getNodeSize(targetNode);

  // Put the child's left-side center at the end of the parent's short drop.
  const desiredTargetTop = sourcePosition.y + sourceSize.height
    + STRUCTURE_WIRE_DROP - targetSize.height / 2;
  const verticalDelta = desiredTargetTop - targetPosition.y;
  const desiredTargetLeft = sourcePosition.x + sourceSize.width + 48;
  const horizontalDelta = Math.max(
    0,
    desiredTargetLeft - targetPosition.x,
  );
  if (Math.abs(verticalDelta) < 0.1 && horizontalDelta === 0) {
    return board.nodes;
  }

  // Move the full folder subtree together so its children keep their spacing.
  const movingIds = new Set<string>([targetNode.id]);
  const pending = [targetNode.id];

  while (pending.length > 0) {
    const parentId = pending.pop();
    if (!parentId) continue;

    board.nodes.forEach((node) => {
      if (
        node.type === "whiteboard"
        && node.data.treeParentId === parentId
        && !movingIds.has(node.id)
      ) {
        movingIds.add(node.id);
        pending.push(node.id);
      }
    });
  }

  return board.nodes.map((node) => {
    if (!movingIds.has(node.id)) return node;
    if (node.parentId && movingIds.has(node.parentId)) return node;

    return {
      ...node,
      position: {
        x: node.position.x + horizontalDelta,
        y: node.position.y + verticalDelta,
      },
    };
  });
}

/** SA-WB-STRUCTURE-WIRE-POSITION — locks each block wire to bottom-to-left anchors. */
function prepareStructureWireConnection(
  board: WhiteboardBoardSnapshot,
  connection: Connection,
): {
  connection: Connection;
  nodes: WhiteboardFlowNode[];
  anchors?: WhiteboardEdgeAnchors;
} {
  const sourceNode = board.nodes.find((node) => node.id === connection.source);
  const targetNode = board.nodes.find((node) => node.id === connection.target);

  // Spines and spacers are receivers, not child blocks in the hanging layout.
  if (
    sourceNode?.type !== "whiteboard"
    || targetNode?.type !== "whiteboard"
    || sourceNode.data.kind === "ring"
    || targetNode.data.kind === "root"
    || targetNode.data.kind === "ring"
  ) {
    return { connection, nodes: board.nodes };
  }

  return {
    connection: {
      ...connection,
      sourceHandle: "free-bottom",
      targetHandle: "target-free-left",
    },
    nodes: moveStructureChildToWireLevel(board, sourceNode, targetNode),
    anchors: {
      source: { side: "bottom", offset: 0 },
      target: { side: "left", offset: 0 },
    },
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
    && (node.data as WhiteboardNodeData).kind !== "root"
    && (node.data as WhiteboardNodeData).kind !== "ring",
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
  const treeParentIds = new Set(
    topLevelNodes.map((node) =>
      node.type === "whiteboard" ? node.data.treeParentId ?? "" : "",
    ),
  );
  const sharedTreeParentId = treeParentIds.size === 1
    ? [...treeParentIds][0] || undefined
    : undefined;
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

        const changedNodes = applyNodeChanges(changes, safeNodes);
        const nodes = mode === "nextjs"
          ? changedNodes.map((node) =>
              node.type === "whiteboard" && node.data.kind === "ring"
                ? {
                    ...node,
                    position: { ...node.position, x: NEXTJS_SPACER_X },
                  }
                : node,
            )
          : changedNodes;
        const nextBoard = syncWhiteboardGraph(mode, { ...board, nodes });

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
        const nextBoard = syncWhiteboardGraph(mode, { ...board, edges });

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
            ...(mode === "nextjs" ? { treeParentId: NEXTJS_ROOT_ID, depth: 1 } : {}),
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
        const syncedBoard = syncWhiteboardGraph(mode, nextBoard);

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: syncedBoard,
          },
        }));

        return id;
      },

      // SA-WB-GROUP-SPACER — adds a small handle on the root line.
      addRing: (mode) => {
        const board = get().boards[mode];
        const root = board.nodes.find(
          (node) => node.type === "whiteboard" && node.data.kind === "root",
        );
        const spacerCount = board.nodes.filter(
          (node) => node.type === "whiteboard" && node.data.kind === "ring",
        ).length;
        const id = globalThis.crypto.randomUUID();
        const ring: WhiteboardFlowNode = {
          id,
          type: "whiteboard",
          position: mode === "nextjs"
            ? {
                x: NEXTJS_SPACER_X,
                y: (root ? root.position.y + 132 : NEXTJS_MIN_NODE_Y) + 60 + spacerCount * 44,
              }
            : { x: 320 + spacerCount * 48, y: 220 },
          style: { width: 44, height: 20 },
          data: {
            title: "Parked group",
            subtitle: "Connect components to move them together",
            description: "A small movable spacer for parking a group on the root line",
            kind: "ring",
            ...(mode === "nextjs" ? { ringGroupId: id } : {}),
          },
          selected: true,
          draggable: true,
          deletable: true,
        };
        const nextBoard = {
          ...board,
          nodes: [
            ...board.nodes.map((node) => ({ ...node, selected: false })),
            ring,
          ],
        };

        set((state) => ({
          boards: { ...state.boards, [mode]: nextBoard },
        }));
      },

      connectNodes: (
        mode,
        connection,
        anchors,
        wireType = DEFAULT_WHITEBOARD_WIRE_TYPE,
      ) => {
        const board = get().boards[mode];
        if (!canCreateWhiteboardWire(connection.source, connection.target, board.edges, board.nodes)) return;

        const wireStyle = getWhiteboardWireStyle(wireType);
        const prepared = wireType === "structure"
          ? prepareStructureWireConnection(board, connection)
          : { connection, nodes: board.nodes };
        const savedAnchors = prepared.anchors ?? anchors;
        const edges = addEdge(
          {
            ...prepared.connection,
            type: wireStyle.edgeType,
            animated: false,
            selectable: true,
            focusable: true,
            interactionWidth: 12,
            data: {
              role: "public",
              wireType,
              stroke: wireStyle.color,
              ...(savedAnchors ? { anchors: savedAnchors } : {}),
            },
            style: {
              stroke: wireStyle.color,
              strokeWidth: wireStyle.strokeWidth,
              strokeOpacity: 0.96,
            },
          },
          board.edges,
        );
        const nextBoard = syncWhiteboardGraph(mode, {
          ...board,
          nodes: prepared.nodes,
          edges,
        });

        set((state) => ({
          boards: {
            ...state.boards,
            [mode]: nextBoard,
          },
        }));
      },

      // SA-WB-WIRE-RECONNECT — keeps the selected wire while its endpoint changes.
      reconnectWire: (mode, oldEdge, connection) => {
        const board = get().boards[mode];
        const edgeData = oldEdge.data as {
          wireType?: WhiteboardWireType;
          starterAttachment?: boolean;
        } | undefined;
        const isStructureWire = !edgeData?.starterAttachment
          && (!edgeData?.wireType || edgeData.wireType === "structure");
        const prepared = isStructureWire
          ? prepareStructureWireConnection(board, connection)
          : { connection, nodes: board.nodes };
        const remainingEdges = board.edges.filter((edge) => edge.id !== oldEdge.id);
        if (!canCreateWhiteboardWire(
          prepared.connection.source,
          prepared.connection.target,
          remainingEdges,
          board.nodes,
        )) return;
        const edges = reconnectFlowEdge(oldEdge, prepared.connection, board.edges)
          .map((edge) => ({
            ...edge,
            type: edge.type ?? oldEdge.type ?? "rubberBand",
            ...(prepared.anchors
              ? { data: { ...edge.data, anchors: prepared.anchors } }
              : {}),
          }));
        const nextBoard = syncWhiteboardGraph(mode, {
          ...board,
          nodes: prepared.nodes,
          edges,
        });

        set((state) => ({
          boards: { ...state.boards, [mode]: nextBoard },
        }));
      },

      // SA-WB-RING-GROUP-MOVE — carries linked nodes and their descendants with the ring.
      moveRingConnectedNodes: (mode, id, delta) => {
        const board = get().boards[mode];
        const connectedIds = new Set<string>();
        board.edges.forEach((edge) => {
          if (edge.source === id) connectedIds.add(edge.target);
          if (edge.target === id) connectedIds.add(edge.source);
        });

        const movingIds = new Set<string>();
        const pending = [...connectedIds];
        while (pending.length) {
          const parentId = pending.pop();
          if (!parentId || movingIds.has(parentId)) continue;
          const node = board.nodes.find((item) => item.id === parentId);
          if (
            !node
            || node.type !== "whiteboard"
            || node.data.kind === "root"
            || node.data.kind === "ring"
          ) continue;

          movingIds.add(parentId);
          board.nodes.forEach((child) => {
            if (
              child.type === "whiteboard"
              && child.data.treeParentId === parentId
              && !movingIds.has(child.id)
            ) pending.push(child.id);
          });
        }

        if (!movingIds.size) return;
        const movement = mode === "nextjs" ? { x: 0, y: delta.y } : delta;
        const nextNodes: WhiteboardFlowNode[] = board.nodes.map((node) => {
          if (!movingIds.has(node.id) || node.selected) return node;
          if (node.parentId && movingIds.has(node.parentId)) return node;

          const position = {
            x: node.position.x + movement.x,
            y: node.position.y + movement.y,
          };

          if (node.type === "whiteboard") {
            return {
              ...node,
              position,
              data: { ...node.data, ringGroupId: id },
            };
          }

          return { ...node, position };
        });
        const nextBoard = syncWhiteboardGraph(mode, { ...board, nodes: nextNodes });

        set((state) => ({
          boards: { ...state.boards, [mode]: nextBoard },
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
            };
          }),
        };
        const syncedBoard = syncWhiteboardGraph(mode, nextBoard);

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
        const syncedBoard = syncWhiteboardGraph(mode, nextBoard);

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
        const syncedBoard = syncWhiteboardGraph(mode, nextBoard);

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
            universal: boards.universal
              ? {
                  ...boards.universal,
                  edges: boards.universal.edges.map((edge) => ({ ...edge, type: "rubberBand" })),
                }
              : state.boards.universal,
            nextjs: syncWhiteboardGraph("nextjs", boards.nextjs ?? state.boards.nextjs),
          },
        }));
      },

      moveNextJsTreeChildren: (id, delta) => {
        const board = get().boards.nextjs;
        const draggedNode = board.nodes.find((node) => node.id === id);
        if (draggedNode?.type === "whiteboard") {
          const ancestorIds = new Set<string>();
          let parentId = draggedNode.parentId;
          while (parentId && !ancestorIds.has(parentId)) {
            ancestorIds.add(parentId);
            const parent = board.nodes.find((node) => node.id === parentId);
            if (parent?.selected) return;
            parentId = parent?.parentId;
          }

          parentId = draggedNode.data.treeParentId;
          while (parentId && !ancestorIds.has(parentId)) {
            ancestorIds.add(parentId);
            const parent = board.nodes.find((node) => node.id === parentId);
            if (parent?.selected) return;
            parentId = parent?.type === "whiteboard"
              ? parent.data.treeParentId
              : undefined;
          }
        }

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
              if (!node.selected) descendants.add(node.id);
              pending.push(node.id);
            }
          });
        }

        if (!descendants.size) return;

        const nextBoard = syncWhiteboardGraph("nextjs", {
          ...board,
          nodes: board.nodes.map((node) => {
            if (!descendants.has(node.id) || node.selected) return node;
            if (node.parentId && descendants.has(node.parentId)) return node;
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
        if (
          !dragged
          || dragged.data.kind === "root"
          || dragged.data.kind === "ring"
        ) return;

        const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
        const draggedPosition = getAbsolutePosition(dragged, nodesById);
        const draggedSize = getNodeSize(dragged);
        const draggedCenterY = draggedPosition.y + draggedSize.height / 2;
        const folderCandidates = board.nodes.filter((candidate) => {
          if (
            candidate.type !== "whiteboard"
            || candidate.id === id
            || candidate.data.kind !== "folder"
          ) return false;

          let ancestorId = candidate.data.treeParentId;
          const visited = new Set<string>();
          while (ancestorId && !visited.has(ancestorId)) {
            if (ancestorId === id) return false;
            visited.add(ancestorId);
            const ancestor = nodesById.get(ancestorId);
            ancestorId = ancestor?.type === "whiteboard"
              ? ancestor.data.treeParentId
              : undefined;
          }

          const folderPosition = getAbsolutePosition(candidate, nodesById);
          const folderSize = getNodeSize(candidate);
          const verticalHit = Math.abs(
            draggedCenterY - (folderPosition.y + folderSize.height / 2),
          ) <= folderSize.height / 2 + 30;
          const horizontalHit = draggedPosition.x >= folderPosition.x - 24
            && draggedPosition.x <= folderPosition.x + folderSize.width + 190;
          return verticalHit && horizontalHit;
        }).sort((a, b) => {
          const aPosition = getAbsolutePosition(a, nodesById);
          const bPosition = getAbsolutePosition(b, nodesById);
          return Math.abs(draggedCenterY - aPosition.y)
            - Math.abs(draggedCenterY - bPosition.y);
        });

        const parentFolder = folderCandidates[0];
        const nextNodes = board.nodes.map((node) => {
          if (node.id !== id || node.type !== "whiteboard") return node;

          if (parentFolder?.type === "whiteboard") {
            const depth = (parentFolder.data.depth
              ?? snapToDepthColumn(getAbsolutePosition(parentFolder, nodesById).x).depth) + 1;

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

          const snap = snapToDepthColumn(draggedPosition.x);
          return {
            ...node,
            position: {
              ...node.position,
              x: node.parentId
                ? node.position.x
                : Math.max(NEXTJS_MIN_NODE_X, snap.x),
            },
            data: {
              ...node.data,
              treeParentId: NEXTJS_ROOT_ID,
              depth: snap.depth,
            },
          };
        });

        const nextBoard = syncWhiteboardGraph("nextjs", {
          ...board,
          nodes: nextNodes,
        });

        set((state) => ({
          boards: {
            ...state.boards,
            nextjs: nextBoard,
          },
        }));
      },

      resetBoard: (mode) => {
        const freshBoard = createInitialBoards()[mode];
        const nextBoard = syncWhiteboardGraph(mode, freshBoard);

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
