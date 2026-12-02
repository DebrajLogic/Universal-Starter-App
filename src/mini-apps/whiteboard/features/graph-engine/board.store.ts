// ============================================================================
// SA-WHITEBOARD-GRAPH-STORE
// Keeps the board model in one place so the canvas only displays the latest state.
// Universal and Next.js boards stay separate, even when both use the same tools.
// ============================================================================
import { applyEdgeChanges, applyNodeChanges, addEdge } from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
} from "@xyflow/react";
import { create } from "zustand";
import { temporal } from "zundo";
import { createNextJsBoard } from "../node-system/nextjs-board.preset";
import type {
  WhiteboardBoardCollection,
  WhiteboardBoardSnapshot,
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardNodeKind,
} from "../node-system/node.types";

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
  updateNodes: (mode: WhiteboardMode, changes: NodeChange<WhiteboardFlowNode>[]) => void;
  updateEdges: (mode: WhiteboardMode, changes: EdgeChange[]) => void;
  addNode: (mode: WhiteboardMode, kind: WhiteboardNodeKind, position: { x: number; y: number }) => string;
  connectNodes: (mode: WhiteboardMode, connection: Connection) => void;
  updateNodeData: (mode: WhiteboardMode, id: string, patch: Partial<WhiteboardNodeData>) => void;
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
    page: "New page",
    component: "New component",
    api: "New API route",
    database: "New database",
    route: "New route",
    view: "New view",
    feature: "New feature",
    engine: "New engine",
    shared: "New shared module",
  };

  return titles[kind];
}

export const useWhiteboardStore = create<WhiteboardStore>()(
  temporal(
    (set, get) => ({
      boards: createInitialBoards(),

      updateNodes: (mode, changes) => {
        const board = get().boards[mode];
        const nodes = applyNodeChanges(changes, board.nodes);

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
            style: { stroke: "#38bdf8", strokeWidth: 2 },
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
