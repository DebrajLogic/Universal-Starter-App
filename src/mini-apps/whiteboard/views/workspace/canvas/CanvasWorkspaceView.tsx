"use client";

// ============================================================================
// SA-WHITEBOARD-CANVAS-WORKSPACE-VIEW
// Brings the library, canvas, toolbar, and inspector into one responsive desk.
// Both modes use the same interaction tools but keep separate board data.
// ============================================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import type { DragEvent, MouseEvent } from "react";
import {
  Background, Controls, MiniMap, Panel, ReactFlow, ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type { Connection, Edge, NodeTypes, NodeChange, EdgeChange } from "@xyflow/react";
import { BlockLibraryPanel } from "./panels/BlockLibraryPanel";
import { NodeInspectorPanel } from "./panels/NodeInspectorPanel";
import { WhiteboardFlowNode, WhiteboardSpineNode } from "./components/WhiteboardFlowNode";
import { WhiteboardToolbar } from "./components/WhiteboardToolbar";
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
  const canvasRef = useRef<HTMLDivElement>(null);
  const { fitView, screenToFlowPosition } = useReactFlow();
  const [isReady, setIsReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("ready");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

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

  // Load both boards once so each one remembers its own last session.
  useEffect(() => {
    const savedBoards = loadWhiteboardBoards();
    if (savedBoards) replaceBoards(savedBoards);
    clearBoardHistory();
    setIsReady(true);
  }, [replaceBoards]);

  // Fit the saved board after it has loaded so the first view is never off-screen.
  useEffect(() => {
    if (isReady) void fitView({ padding: 0.22, duration: 250 });
  }, [fitView, isReady]);

  // Save changes after a short pause so dragging does not write on every pixel.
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

  const onSelectionChange = useCallback(
    ({ nodes }: { nodes: FlowNode[]; edges: Edge[] }) => {
      const nextId = nodes[0]?.id ?? null;
      setSelectedNodeId(nextId);
      if (nextId) setIsInspectorOpen(true);
    },
    [],
  );

  const addBlock = useCallback(
    (kind: WhiteboardNodeKind) => {
      const bounds = canvasRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const position = screenToFlowPosition({
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      });

      const id = addNode(mode, kind, position);
      setSelectedNodeId(id);
      setIsInspectorOpen(true);
      setIsLibraryOpen(false);
    },
    [addNode, mode, screenToFlowPosition],
  );

  const updateSelectedNode = useCallback(
    (id: string, patch: { title?: string; subtitle?: string; description?: string }) =>
      updateNodeData(mode, id, patch),
    [mode, updateNodeData],
  );

  const deleteSelectedNode = useCallback(
    (id: string) => {
      removeNode(mode, id);
      setSelectedNodeId(null);
      setIsInspectorOpen(false);
    },
    [mode, removeNode],
  );

  return (
    <div data-component-id="SA-WHITEBOARD-CANVAS-WORKSPACE" className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0b0e14]">
      <WhiteboardToolbar
        mode={mode}
        saveState={saveState}
        onUndo={undoBoardChange}
        onRedo={redoBoardChange}
        onFit={() => void fitView({ padding: 0.22, duration: 250 })}
        onToggleLibrary={() => setIsLibraryOpen((open) => !open)}
        onToggleInspector={() => setIsInspectorOpen((open) => !open)}
      />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <BlockLibraryPanel mode={mode} isOpen={isLibraryOpen} onAdd={addBlock} onClose={() => setIsLibraryOpen(false)} />
        <div ref={canvasRef} className="relative min-h-0 min-w-0 flex-1">
          <ReactFlow<FlowNode, Edge>
            nodes={board.nodes}
            edges={board.edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={onSelectionChange}
            fitView
            fitViewOptions={{ padding: 0.22 }}
            minZoom={0.16}
            maxZoom={2}
            nodesDraggable
            nodesConnectable
            elementsSelectable
            deleteKeyCode={["Backspace", "Delete"]}
            onlyRenderVisibleElements
            defaultEdgeOptions={{ type: "smoothstep", style: { stroke: "#64748b", strokeWidth: 1.8 } }}
            connectionLineStyle={{ stroke: "#38bdf8", strokeWidth: 2 }}
            className={`whiteboard-flow whiteboard-flow--${activeTool}`}
          >
            <Background color="rgba(148,163,184,.22)" gap={22} size={1} />
            <Controls position="bottom-left" showInteractive={false} />
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(node) => node.type === "spine" ? "#38bdf8" : "#475569"}
              maskColor="rgba(3,7,18,.72)"
            />
            {mode === "universal" && board.nodes.length === 0 && (
              <Panel position="top-center" className="pointer-events-none mt-16">
                <div className="rounded-xl border border-dashed border-slate-600/70 bg-slate-950/70 px-5 py-4 text-center shadow-xl backdrop-blur">
                  <p className="text-sm font-semibold text-slate-200">Your canvas is clear.</p>
                  <p className="mt-1 text-xs text-slate-500">Add a block from the library to start building.</p>
                </div>
              </Panel>
            )}
            {mode === "nextjs" && (
              <Panel position="top-left" className="pointer-events-none">
                <div className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-[10px] text-slate-400 backdrop-blur">
                  ROOT SPINE <span className="mx-1 text-cyan-400">/</span> SECTION SPINES
                </div>
              </Panel>
            )}
          </ReactFlow>
        </div>
        <NodeInspectorPanel
          node={selectedNode}
          isOpen={isInspectorOpen}
          onChange={updateSelectedNode}
          onDelete={deleteSelectedNode}
          onClose={() => setIsInspectorOpen(false)}
        />
        {(isLibraryOpen || isInspectorOpen) && (
          <button
            type="button"
            aria-label="Close open panels"
            onClick={() => {
              setIsLibraryOpen(false);
              setIsInspectorOpen(false);
            }}
            className="absolute inset-0 z-10 bg-black/40 lg:hidden"
          />
        )}
      </div>
    </div>
  );
}

export function CanvasWorkspaceView({ mode }: CanvasWorkspaceViewProps) {
  return (
    <ReactFlowProvider>
      <CanvasWorkspaceContent mode={mode} />
    </ReactFlowProvider>
  );
}
