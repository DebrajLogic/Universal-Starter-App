"use client";

// ============================================================================
// WB-WHITEBOARD-VIEW
// Brings the canvas, toolbox, toolbar, and tree around one shared board state.
// It also upgrades old starter saves once, while keeping a user's new edits.
// ============================================================================
import { useCallback, useEffect, useRef, useState } from "react";

import type { DragEvent } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
} from "@xyflow/react";

import { useWhiteboardStore } from "../../features/engines/core-engines/graph-engine/board.store";
import {
  createNextJsBoard,
  syncNextJsSpine,
} from "../../features/node-system/nextjs-board.preset";
import { useWhiteboardToolState } from "../../features/engines/interaction-engine";
import type {
  WhiteboardBoardSnapshot,
  WhiteboardFlowNode as FlowNode,
  WhiteboardMode,
  WhiteboardNodeKind,
  WhiteboardRoleFilter,
  WhiteboardEdgeAnchors,
} from "../../features/node-system/node.types";
import {
  loadWhiteboardBoards,
  saveWhiteboardBoards,
  scheduleWhiteboardSave,
} from "../../features/engines/persistence-engine";
import {
  clearBoardHistory,
  redoBoardChange,
  undoBoardChange,
} from "../../features/engines/history-engine";
import { useWhiteboardViewport } from "../../features/engines/viewport-engine";
import { getWhiteboardTopLevelSelection } from "../../features/engines/selection-engine";
import { getWhiteboardRenderableEdges } from "../../features/engines/rendering-engine";
import { BlockPalette } from "./palette/BlockPalette";
import { DEFAULT_WHITEBOARD_WIRE_TYPE } from "../../features/wire-system/wire.config";
import type { WhiteboardWireType } from "../../features/wire-system/wire.types";
import { CanvasWorkspace } from "../../features/engines/core-engines/canvas-engine/components/CanvasWorkspace";
import { TopToolbar } from "../../features/engines/core-engines/canvas-engine/components/TopToolbar";
import { TreePreviewSidebar } from "../../features/engines/core-engines/canvas-engine/components/TreePreviewSidebar";
import { EngineActivityPanel } from "../../features/engines/core-engines/canvas-engine/components/EngineActivityPanel";
import { reportWhiteboardEngineActivity } from "../../features/engines/engine-activity/engine-activity.store";
import { snapWhiteboardDrop } from "../../features/engines/drop-engine/drop-snap.engine";

interface WhiteboardViewProps {
  mode: WhiteboardMode;
}

type SaveState = "ready" | "saving" | "saved" | "error";

const OLD_STARTER_NODE_IDS = new Set([
  "application-root", "application-spine",
  "routes", "routes-spine", "app-routes", "app-layout",
  "views", "views-spine", "public-views", "admin-views",
  "features", "features-spine", "auth-feature", "catalog-feature",
  "engines", "engines-spine", "state-engine", "storage-engine",
  "shared", "shared-spine", "shared-components", "shared-types",
  "starter-src", "starter-public", "starter-app", "starter-components",
  "starter-views", "starter-features", "starter-shared", "starter-ui",
  "starter-package", "starter-tsconfig", "starter-next-config",
  "starter-node-modules",
]);

function upgradeSavedNextJsBoard(
  savedBoard: WhiteboardBoardSnapshot | undefined,
): WhiteboardBoardSnapshot | undefined {
  if (!savedBoard || savedBoard.templateVersion === 6) return savedBoard;

  const freshBoard = createNextJsBoard();
  const oldRoot = savedBoard.nodes.find((node) => node.id === "application-root");
  const freshNodes = freshBoard.nodes.map((node) => {
    if (
      node.id !== "application-root"
      || node.type !== "whiteboard"
      || oldRoot?.type !== "whiteboard"
    ) return node;

    return { ...node, data: { ...node.data, title: oldRoot.data.title } };
  });
  const customNodes = savedBoard.nodes.filter((node) => {
    if (OLD_STARTER_NODE_IDS.has(node.id)) return false;
    return node.type !== "whiteboard" || !node.data.starter;
  });
  const migratedNodeIds = new Set(
    [...freshNodes, ...customNodes].map((node) => node.id),
  );
  const customEdges = savedBoard.edges.filter((edge) =>
    !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment
    && migratedNodeIds.has(edge.source)
    && migratedNodeIds.has(edge.target),
  );

  return syncNextJsSpine({
    ...freshBoard,
    nodes: [...freshNodes, ...customNodes],
    edges: customEdges,
  });
}

function WhiteboardViewContent({ mode }: WhiteboardViewProps) {
  const {
    fitBoard,
    fitSelection,
    screenToCanvasPosition,
    zoomIn,
    zoomOut,
  } = useWhiteboardViewport();
  const [isReady, setIsReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("ready");
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<WhiteboardRoleFilter>("all");
  const [isTreeOpen, setIsTreeOpen] = useState(true);
  const [isEngineActivityOpen, setIsEngineActivityOpen] = useState(true);
  const [isPaletteOpen, setIsPaletteOpen] = useState(true);
  const [selectedWireType, setSelectedWireType] =
    useState<WhiteboardWireType>(DEFAULT_WHITEBOARD_WIRE_TYPE);
  const { activeTool, setActiveTool } = useWhiteboardToolState();

  const board = useWhiteboardStore((state) => state.boards[mode]);
  const updateNodes = useWhiteboardStore((state) => state.updateNodes);
  const updateEdges = useWhiteboardStore((state) => state.updateEdges);
  const addNode = useWhiteboardStore((state) => state.addNode);
  const connectNodes = useWhiteboardStore((state) => state.connectNodes);
  const updateNodeData = useWhiteboardStore((state) => state.updateNodeData);
  const groupSelectedNodes = useWhiteboardStore((state) => state.groupSelectedNodes);
  const finishNextJsNodeDrag = useWhiteboardStore((state) => state.finishNextJsNodeDrag);
  const moveNextJsTreeChildren = useWhiteboardStore((state) => state.moveNextJsTreeChildren);
  const moveRingConnectedNodes = useWhiteboardStore((state) => state.moveRingConnectedNodes);
  const addRing = useWhiteboardStore((state) => state.addRing);
  const reconnectWire = useWhiteboardStore((state) => state.reconnectWire);
  const replaceBoards = useWhiteboardStore((state) => state.replaceBoards);

  const selectedNodeIds = getWhiteboardTopLevelSelection(board.nodes);
  const previousSelectionRef = useRef<string | null>(null);
  const selectionSignature = selectedNodeIds.join("|");

  // Signal only when the selected block list changes, including when it clears.
  useEffect(() => {
    if (previousSelectionRef.current === selectionSignature) return;
    previousSelectionRef.current = selectionSignature;
    reportWhiteboardEngineActivity("selection");
  }, [selectionSignature]);

  useEffect(() => {
    reportWhiteboardEngineActivity("rendering");
  }, [board.edges, roleFilter]);

  // Load both saved boards once. Old Next.js presets receive the new starter map.
  useEffect(() => {
    const savedBoards = loadWhiteboardBoards();
    if (savedBoards) {
      replaceBoards({
        ...savedBoards,
        nextjs: upgradeSavedNextJsBoard(savedBoards.nextjs),
      });
      // Save the safe migration so the old starter map is not rebuilt next time.
      saveWhiteboardBoards(useWhiteboardStore.getState().boards);
    }
    clearBoardHistory();
    setIsReady(true);
  }, [replaceBoards]);

  // Upgrade old saved layouts once; keep custom blocks and their links while attaching them to the root line.
  useEffect(() => {
    if (!isReady || mode !== "nextjs") return;
    const currentBoard = useWhiteboardStore.getState().boards.nextjs;
    if (currentBoard.templateVersion === 6) return;
    replaceBoards({
      nextjs: upgradeSavedNextJsBoard(currentBoard),
    });
  }, [isReady, mode, replaceBoards]);

  // Fit the board only after the canvas has a real size.
  useEffect(() => {
    if (!isReady) return;

    const frame = window.requestAnimationFrame(() => {
      void fitBoard();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [fitBoard, isReady]);

  // SA-WB-PERSISTENCE-SUBSCRIPTION — save graph changes without writing each drag pixel.
  useEffect(() => {
    if (!isReady) return;

    let cancelPendingSave: (() => void) | null = null;
    const unsubscribe = useWhiteboardStore.subscribe((state, previous) => {
      if (state.boards === previous.boards) return;

      cancelPendingSave?.();
      cancelPendingSave = scheduleWhiteboardSave(state.boards, setSaveState);
    });

    return () => {
      unsubscribe();
      cancelPendingSave?.();
    };
  }, [isReady]);

  // Ctrl/Cmd+Z works even when the canvas has focus.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.isContentEditable
        || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");

      if (isTyping || !(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() !== "z") return;

      event.preventDefault();
      if (event.shiftKey) redoBoardChange();
      else undoBoardChange();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange<FlowNode>[]) => {
      const hasObjectChange = changes.some((change) =>
        change.type === "position"
        || change.type === "dimensions"
        || change.type === "remove"
        || change.type === "add"
        || change.type === "replace",
      );
      if (hasObjectChange) reportWhiteboardEngineActivity("object");
      updateNodes(mode, changes);
    },
    [mode, updateNodes],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      const hasConnectionChange = changes.some((change) =>
        change.type === "add"
        || change.type === "remove"
        || change.type === "replace",
      );
      if (hasConnectionChange) {
        reportWhiteboardEngineActivity("connection");
      }
      updateEdges(mode, changes);
    },
    [mode, updateEdges],
  );

  const onConnect = useCallback(
    (connection: Connection, anchors?: WhiteboardEdgeAnchors) =>
      connectNodes(mode, connection, anchors, selectedWireType),
    [connectNodes, mode, selectedWireType],
  );

  // After release, set the folder parent and depth without shifting neighbors.
  const onNodeDragStop = useCallback((node: FlowNode) => {
    if (mode === "nextjs") finishNextJsNodeDrag(node.id);
  }, [finishNextJsNodeDrag, mode]);

  const onMoveTreeChildren = useCallback((
    id: string,
    delta: { x: number; y: number },
  ) => {
    if (mode === "nextjs") moveNextJsTreeChildren(id, delta);
  }, [mode, moveNextJsTreeChildren]);

  const onMoveRingGroup = useCallback((
    id: string,
    delta: { x: number; y: number },
  ) => {
    moveRingConnectedNodes(mode, id, delta);
  }, [mode, moveRingConnectedNodes]);

  const onAddSpacer = useCallback(() => {
    addRing(mode);
  }, [addRing, mode]);

  const onReconnect = useCallback((oldEdge: Edge, connection: Connection) => {
    reconnectWire(mode, oldEdge, connection);
  }, [mode, reconnectWire]);

  const placeBlock = useCallback((
    kind: WhiteboardNodeKind,
    screenX: number,
    screenY: number,
  ) => {
    const position = screenToCanvasPosition({ x: screenX, y: screenY });
    addNode(mode, kind, mode === "nextjs" ? position : snapWhiteboardDrop(position));
  }, [addNode, mode, screenToCanvasPosition]);

  // A palette click places the new block in the middle of the visible canvas.
  const onAddKind = useCallback((kind: WhiteboardNodeKind) => {
    const canvas = document.querySelector(".whiteboard-flow-shell");
    const bounds = canvas?.getBoundingClientRect();
    const screenX = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2;
    const screenY = bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2;
    const blockCount = board.nodes.filter(
      (node) =>
        node.type === "whiteboard"
        && !node.data.starter
        && node.data.kind !== "root"
        && node.data.kind !== "ring",
    ).length;
    placeBlock(kind, screenX, screenY + blockCount * 52);
  }, [board.nodes, placeBlock]);

  const onCanvasDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const onCanvasDrop = useCallback((event: DragEvent) => {
    event.preventDefault();
    const kind = event.dataTransfer.getData(
      "application/x-whiteboard-node",
    ) as WhiteboardNodeKind;

    if (kind) placeBlock(kind, event.clientX, event.clientY);
  }, [placeBlock]);

  const visibleEdges = getWhiteboardRenderableEdges(board.edges, roleFilter);

  const onStartRename = useCallback((id: string) => {
    setEditingNodeId(id);
  }, []);

  const onCommitRename = useCallback((id: string, title: string) => {
    updateNodeData(mode, id, { title });
    setEditingNodeId(null);
  }, [mode, updateNodeData]);

  const onCancelRename = useCallback(() => {
    setEditingNodeId(null);
  }, []);

  const onCreateContainer = useCallback(() => {
    groupSelectedNodes(mode, selectedNodeIds);
  }, [groupSelectedNodes, mode, selectedNodeIds]);

  return (
    <div
      data-component-id="SA-WB-WHITEBOARD-VIEW"
      data-inspector-name="Whiteboard workspace with canvas, tree, and toolbox"
      className="whiteboard-workspace"
    >
      <div
        data-component-id="SA-WB-MAGNETIC-EDGE-FEEDBACK"
        data-inspector-name="Screen edges light up and ripple toward a docking panel"
        aria-hidden="true"
        className="whiteboard-magnetic-edge-layer"
      >
        <span className="whiteboard-magnetic-edge whiteboard-magnetic-edge--top" />
        <span className="whiteboard-magnetic-edge whiteboard-magnetic-edge--right" />
        <span className="whiteboard-magnetic-edge whiteboard-magnetic-edge--bottom" />
        <span className="whiteboard-magnetic-edge whiteboard-magnetic-edge--left" />
      </div>
      <CanvasWorkspace
        mode={mode}
        activeTool={activeTool}
        nodes={board.nodes}
        edges={visibleEdges}
        selectedWireType={selectedWireType}
        editingNodeId={editingNodeId}
        onStartRename={onStartRename}
        onCommitRename={onCommitRename}
        onCancelRename={onCancelRename}
        onAddRing={onAddSpacer}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={onCanvasDragOver}
        onDrop={onCanvasDrop}
        onNodeDragStop={onNodeDragStop}
        onMoveTreeChildren={onMoveTreeChildren}
        onMoveRingGroup={onMoveRingGroup}
        onReconnect={onReconnect}
      />

      <TopToolbar
        mode={mode}
        saveState={saveState}
        roleFilter={roleFilter}
        activeTool={activeTool}
        onActiveToolChange={setActiveTool}
        onAddSpacer={onAddSpacer}
        onRoleFilterChange={setRoleFilter}
        onUndo={undoBoardChange}
        onRedo={redoBoardChange}
        onFit={() => void fitBoard()}
        selectedCount={selectedNodeIds.length}
        onFitSelection={() => void fitSelection(selectedNodeIds)}
        onZoomIn={() => void zoomIn({ duration: 160 })}
        onZoomOut={() => void zoomOut({ duration: 160 })}
      />

      <div className="whiteboard-left-panel-stack">
        <EngineActivityPanel
          isOpen={isEngineActivityOpen}
          onToggle={() => setIsEngineActivityOpen((current) => !current)}
        />
        <TreePreviewSidebar
          nodes={board.nodes}
          edges={board.edges}
          mode={mode}
          isOpen={isTreeOpen}
          onToggle={() => setIsTreeOpen((current) => !current)}
        />
      </div>

      <BlockPalette
        selectedCount={selectedNodeIds.length}
        onAddKind={onAddKind}
        onAddRing={onAddSpacer}
        onCreateContainer={onCreateContainer}
        selectedWireType={selectedWireType}
        onSelectWireType={setSelectedWireType}
        isOpen={isPaletteOpen}
        onToggle={() => setIsPaletteOpen((current) => !current)}
      />
    </div>
  );
}

export function WhiteboardView({ mode }: WhiteboardViewProps) {
  return (
    <div
      data-component-id="SA-WB-REACT-FLOW-PROVIDER"
      data-inspector-name="Whiteboard interaction provider"
      className="h-full min-h-0 w-full flex-1"
    >
      <ReactFlowProvider>
        <WhiteboardViewContent mode={mode} />
      </ReactFlowProvider>
    </div>
  );
}
