"use client";

// ============================================================================
// SA-WHITEBOARD-CANVAS-WORKSPACE-VIEW
// Gives the canvas most of the screen and keeps all blocks in one right drawer.
// Clicking a library block selects it; clicking the canvas places it.
// Dragging a library block places it at the exact drop point.
// ============================================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import {
  Background, Panel, ReactFlow, ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type { Connection, Edge, NodeTypes, NodeChange, EdgeChange } from "@xyflow/react";
import { WorkspaceRightPanel } from "./panels/WorkspaceRightPanel";
import { WhiteboardFlowNode, WhiteboardSpineNode } from "./components/WhiteboardFlowNode";
import { WhiteboardToolbar } from "./components/WhiteboardToolbar";
import type { WhiteboardTool } from "./components/WhiteboardToolbar";
import { useWhiteboardStore } from "../../../features/graph-engine/board.store";
import type {
  WhiteboardFlowNode as FlowNode,
  WhiteboardMode,
  WhiteboardNodeKind,
} from "../../../features/node-system/node.types";
import {
  loadWhiteboardBoards,
  saveWhiteboardBoards,
} from "../../../engines/core-engines/local-storage/board-storage.engine";
import {
  clearBoardHistory,
  redoBoardChange,
  undoBoardChange,
} from "../../../engines/core-engines/state-history/board-history.engine";

const NODE_TYPES: NodeTypes = {
  whiteboard: WhiteboardFlowNode,
  spine: WhiteboardSpineNode,
};

interface CanvasWorkspaceViewProps {
  mode: WhiteboardMode;
}

type SaveState = "ready" | "saving" | "saved" | "error";

function CanvasWorkspaceContent({ mode }: CanvasWorkspaceViewProps) {
  const { fitView, screenToFlowPosition, zoomIn, zoomOut } = useReactFlow();
  const [isReady, setIsReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("ready");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<WhiteboardNodeKind | null>(null);
  const [activeTool, setActiveTool] = useState<WhiteboardTool>("select");

  const board = useWhiteboardStore((state) => state.boards[mode]);
  const updateNodes = useWhiteboardStore((state) => state.updateNodes);
  const updateEdges = useWhiteboardStore((state) => state.updateEdges);
  const addNode = useWhiteboardStore((state) => state.addNode);
  const connectNodes = useWhiteboardStore((state) => state.connectNodes);
  const updateNodeData = useWhiteboardStore((state) => state.updateNodeData);
  const removeNode = useWhiteboardStore((state) => state.removeNode);
  const replaceBoards = useWhiteboardStore((state) => state.replaceBoards);

  const selectedNode = useMemo(
    () => board.nodes.find((node) => node.id === selectedNodeId) ?? null,
    [board.nodes, selectedNodeId],
  );

  // Load both boards once so each canvas remembers its own last session.
  useEffect(() => {
    const savedBoards = loadWhiteboardBoards();
    if (savedBoards) replaceBoards(savedBoards);
    clearBoardHistory();
    setIsReady(true);
  }, [replaceBoards]);

  // Wait until the canvas has a real size before fitting the saved board.
  // This prevents blocks from being stranded outside the visible workspace.
  useEffect(() => {
    if (!isReady) return;

    const frame = window.requestAnimationFrame(() => {
      void fitView({ padding: 0.2, duration: 180 });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [fitView, isReady]);

  // Save edits after a short pause so dragging never writes on every pixel.
  useEffect(() => {
    if (!isReady) return;

    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useWhiteboardStore.subscribe((state, previous) => {
      if (state.boards === previous.boards) return;
      setSaveState("saving");
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const didSave = saveWhiteboardBoards(state.boards);
        setSaveState(didSave ? "saved" : "error");
      }, 350);
    });

    return () => {
      unsubscribe();
      if (saveTimer) clearTimeout(saveTimer);
    };
  }, [isReady]);

  const onNodesChange = useCallback(
    (changes: NodeChange<FlowNode>[]) => updateNodes(mode, changes),
    [mode, updateNodes],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => updateEdges(mode, changes),
    [mode, updateEdges],
  );

  const onConnect = useCallback(
    (connection: Connection) => connectNodes(mode, connection),
    [connectNodes, mode],
  );

  const placeBlock = useCallback((kind: WhiteboardNodeKind, screenX: number, screenY: number) => {
    const position = screenToFlowPosition({ x: screenX, y: screenY });
    const id = addNode(mode, kind, position);
    setSelectedNodeId(id);
    setSelectedKind(null);
    setActiveTool("select");
  }, [addNode, mode, screenToFlowPosition]);

  const onPaneClick = useCallback((event: MouseEvent) => {
    if (!selectedKind || activeTool !== "select") return;
    placeBlock(selectedKind, event.clientX, event.clientY);
  }, [activeTool, placeBlock, selectedKind]);

  const onCanvasDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const onCanvasDrop = useCallback((event: DragEvent) => {
    event.preventDefault();
    const kind = event.dataTransfer.getData("application/x-whiteboard-node") as WhiteboardNodeKind;
    if (!kind) return;
    placeBlock(kind, event.clientX, event.clientY);
  }, [placeBlock]);

  const onNodeClick = useCallback((_: unknown, node: FlowNode) => {
    setSelectedNodeId(node.id);
    setSelectedKind(null);
  }, []);

  const onSelectionChange = useCallback(
    ({ nodes }: { nodes: FlowNode[]; edges: Edge[] }) => {
      const nextId = nodes[0]?.id ?? null;
      setSelectedNodeId(nextId);
      if (nextId) {
        setSelectedKind(null);
      }
    },
    [],
  );

  const updateSelectedNode = useCallback(
    (id: string, patch: { title?: string; subtitle?: string; description?: string }) =>
      updateNodeData(mode, id, patch),
    [mode, updateNodeData],
  );

  const deleteSelectedNode = useCallback((id: string) => {
    removeNode(mode, id);
    setSelectedNodeId(null);
  }, [mode, removeNode]);

  const onToolChange = useCallback((tool: WhiteboardTool) => {
    setActiveTool(tool);
    if (tool !== "select") setSelectedKind(null);
  }, []);

  return (
    <div
      data-component-id="SA-WHITEBOARD-CANVAS-WORKSPACE-CONTENT"
      data-inspector-name="Whiteboard canvas workspace content"
      className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#0b0e14]"
    >
      <WhiteboardToolbar
        mode={mode}
        activeTool={activeTool}
        saveState={saveState}
        onToolChange={onToolChange}
        onUndo={undoBoardChange}
        onRedo={redoBoardChange}
        onFit={() => void fitView({ padding: 0.16, duration: 250 })}
        onZoomIn={() => void zoomIn({ duration: 160 })}
        onZoomOut={() => void zoomOut({ duration: 160 })}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div
          data-component-id="SA-WHITEBOARD-CANVAS-SURFACE"
          data-inspector-name="Main interactive canvas surface"
          className="whiteboard-flow-shell min-h-0 min-w-0 flex-1"
          onDragOver={onCanvasDragOver}
          onDrop={onCanvasDrop}
        >
          <ReactFlow<FlowNode, Edge>
            nodes={board.nodes}
            edges={board.edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onPaneClick={onPaneClick}
            onNodeClick={onNodeClick}
            onSelectionChange={onSelectionChange}
            style={{ width: "100%", height: "100%" }}
            minZoom={0.16}
            maxZoom={2}
            zoomOnScroll
            zoomOnPinch
            zoomOnDoubleClick
            nodesDraggable={activeTool === "select"}
            nodesConnectable={activeTool === "connect"}
            elementsSelectable={activeTool === "select"}
            panOnDrag={activeTool === "pan" ? true : [1]}
            deleteKeyCode={["Backspace", "Delete"]}
            defaultEdgeOptions={{ type: "smoothstep", style: { stroke: "#64748b", strokeWidth: 1.8 } }}
            connectionLineStyle={{ stroke: "#38bdf8", strokeWidth: 2 }}
            className={`whiteboard-flow whiteboard-flow--${activeTool}`}
          >
            <Background color="rgba(148,163,184,.16)" gap={24} size={1} />
            {mode === "universal" && board.nodes.length === 0 && !selectedKind && (
              <Panel position="top-center" className="pointer-events-none mt-16">
                <div className="rounded-xl border border-dashed border-slate-600/70 bg-slate-950/70 px-5 py-4 text-center shadow-xl backdrop-blur">
                  <p className="text-sm font-semibold text-slate-200">Your canvas is clear.</p>
                  <p className="mt-1 text-xs text-slate-500">Choose a block on the right, then click here to place it.</p>
                </div>
              </Panel>
            )}
            {selectedKind && activeTool === "select" && (
              <Panel position="top-center" className="pointer-events-none mt-4">
                <div className="rounded-full border border-cyan-400/30 bg-slate-950/85 px-3 py-1.5 text-[10px] text-cyan-200 shadow-lg">
                  {selectedKind} selected — click the canvas to place it
                </div>
              </Panel>
            )}
            {mode === "nextjs" && (
              <Panel position="top-left" className="pointer-events-none">
                <div className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-[10px] text-slate-500 backdrop-blur">
                  ROOT SPINE <span className="mx-1 text-cyan-400">/</span> SECTION SPINES
                </div>
              </Panel>
            )}
          </ReactFlow>
        </div>

        <WorkspaceRightPanel
          mode={mode}
          selectedNode={selectedNode}
          selectedKind={selectedKind}
          onSelectKind={(kind) => {
            setSelectedKind(kind);
            setSelectedNodeId(null);
            setActiveTool("select");
          }}
          onChangeNode={updateSelectedNode}
          onDeleteNode={deleteSelectedNode}
          onShowBlocks={() => {
            setSelectedNodeId(null);
            setSelectedKind(null);
          }}
        />
      </div>
    </div>
  );
}

export function CanvasWorkspaceView({ mode }: CanvasWorkspaceViewProps) {
  return (
    <div
      data-component-id="SA-WHITEBOARD-CANVAS-REACT-FLOW-PROVIDER"
      data-inspector-name="React Flow canvas provider"
      className="flex h-full min-h-0 w-full flex-1"
    >
      <ReactFlowProvider>
        <CanvasWorkspaceContent mode={mode} />
      </ReactFlowProvider>
    </div>
  );
}
