"use client";

// ============================================================================
// WB-CANVAS-WORKSPACE
// Keeps the board feeling like paper: move blocks, select groups, and connect
// from their borders without switching tools. The view owns all saved state.
// ============================================================================
import {
  Background,
  ConnectionMode,
  MiniMap,
  SelectionMode,
  Panel,
  ReactFlow,
  useViewport,
} from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
  EdgeTypes,
} from "@xyflow/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DragEvent, PointerEvent as ReactPointerEvent } from "react";

import { StructureWireEdge } from "../../../../wire-system/components/edges/StructureWireEdge";
import { FunctionWireEdge } from "../../../../wire-system/components/edges/FunctionWireEdge";
import { OtherWireEdge } from "../../../../wire-system/components/edges/OtherWireEdge";
import {
  getWhiteboardWireStyle,
  STRUCTURE_WIRE_DROP,
} from "../../../../wire-system/wire.config";
import type { WhiteboardWireType } from "../../../../wire-system/wire.types";
import { findNearestNodeRim, getFacingNodeAnchor } from "../../../interaction-engine/hit-test/hit-test.engine";
import {
  beginWhiteboardPointerSession,
  cancelWhiteboardPointerSession,
  finishWhiteboardPointerSession,
  moveWhiteboardPointerSession,
} from "../../../pointer-engine/pointer-session.engine";
import type { WhiteboardPointerSession } from "../../../pointer-engine/pointer-session.engine";
import {
  paintConnectSource,
  paintConnectTarget,
} from "../../../interaction-engine/visual-feedback/interaction-feedback.engine";
import { canCreateWhiteboardWire } from "../../../connection-engine/wire-gatekeeper.engine";
import type {
  WhiteboardActiveTool,
  WhiteboardGestureMode,
  WhiteboardInteractionState,
} from "../../../interaction-engine/gesture-control/gesture.types";
import {
  beginWhiteboardConnection,
  cancelWhiteboardConnection,
  createWhiteboardInteractionState,
} from "../../../interaction-engine/interaction-controller.engine";
import { releaseWhiteboardGesture, tryLockWhiteboardGesture } from "../../../interaction-engine/gesture-control/gesture-control.engine";

import type {
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardEdgeAnchors,
} from "../../../../node-system/node.types";
import { WhiteboardNodeActionsContext } from "../../../../node-system/components/node-context";
import { WHITEBOARD_NODE_TYPES } from "../../../../node-system/components/node-registry";
import { getWhiteboardNodeCapabilities } from "../../../../node-system/node-behavior";
import {
  NEXTJS_DEPTH_LANE_BASE_X,
  NEXTJS_DEPTH_LANE_STEP,
  NEXTJS_DEPTH_LANE_WIDTH,
} from "../../../../node-system/nextjs-board.preset";

interface CanvasWorkspaceProps {
  mode: WhiteboardMode;
  activeTool: WhiteboardActiveTool;
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  selectedWireType: WhiteboardWireType;
  editingNodeId: string | null;
  onStartRename: (id: string) => void;
  onCommitRename: (id: string, title: string) => void;
  onCancelRename: () => void;
  onNodesChange: (changes: NodeChange<WhiteboardFlowNode>[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection, anchors?: WhiteboardEdgeAnchors) => void;
  onDragOver: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
  onNodeDragStop: (node: WhiteboardFlowNode) => void;
  onMoveTreeChildren: (id: string, delta: { x: number; y: number }) => void;
  onMoveRingGroup: (id: string, delta: { x: number; y: number }) => void;
  onAddRing: () => void;
  onReconnect: (oldEdge: Edge, connection: Connection) => void;
}

const EDGE_HIT_SIZE = 10;
const EDGE_TYPES: EdgeTypes = {
  structureWire: StructureWireEdge,
  functionWire: FunctionWireEdge,
  otherWire: OtherWireEdge,
  rubberBand: FunctionWireEdge,
};

function getFreeWirePreviewPath(
  preview: { x1: number; y1: number; x2: number; y2: number },
  wireType: WhiteboardWireType,
): string {
  if (wireType === "structure") {
    // SA-WB-STRUCTURE-WIRE-PREVIEW — show the short drop and rightward run.
    const dropY = preview.y1 + STRUCTURE_WIRE_DROP;
    return [
      "M", preview.x1, preview.y1,
      "L", preview.x1, dropY,
      "L", preview.x2, dropY,
    ].join(" ");
  }

  const distance = Math.hypot(
    preview.x2 - preview.x1,
    preview.y2 - preview.y1,
  );
  const pull = Math.max(32, Math.min(150, distance * 0.38));
  const direction = preview.x2 >= preview.x1 ? 1 : -1;

  return [
    "M", preview.x1, preview.y1,
    "C", preview.x1 + pull * direction, preview.y1,
    preview.x2 - pull * direction, preview.y2,
    preview.x2, preview.y2,
  ].join(" ");
}

const DEPTH_LANE_LABELS = [
  "Root",
  "App / Features / Shared",
  "Route / Domain",
  "Sub-folder",
  "Leaf Files",
];

/** SA-WB-DEPTH-SWIMLANES — shows the depth columns behind the live canvas. */
function DepthSwimlanes({ nodes }: { nodes: WhiteboardFlowNode[] }) {
  const viewport = useViewport();
  const maxDepth = Math.max(
    4,
    ...nodes
      .filter((node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
        node.type === "whiteboard" && node.data.kind !== "root",
      )
      .map((node) => node.data.depth ?? 1),
  );

  return (
    <Panel
      position="top-left"
      className="!pointer-events-none !z-0 !m-0 !h-full !w-full !max-w-none"
      style={{ zIndex: 0, top: 0, left: 0 }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: maxDepth + 1 }, (_, depth) => {
          const laneLeft = NEXTJS_DEPTH_LANE_BASE_X + depth * NEXTJS_DEPTH_LANE_STEP;
          const label = depth <= 4
            ? DEPTH_LANE_LABELS[depth]
            : "Nested";
          const screenLeft = viewport.x + laneLeft * viewport.zoom;
          const screenWidth = NEXTJS_DEPTH_LANE_WIDTH * viewport.zoom;

          return (
            <div
              key={depth}
              data-component-id={"SA-WB-DEPTH-LANE-" + depth}
              data-inspector-name={"Depth " + depth + " swimlane"}
              className="absolute bottom-0 top-0 border-x border-white/[0.035]"
              style={{
                left: screenLeft,
                width: screenWidth,
                background: depth === 0
                  ? "rgba(34,211,238,0.035)"
                  : depth % 2 === 0
                    ? "rgba(148,163,184,0.018)"
                    : "rgba(148,163,184,0.032)",
              }}
            >
              <div className="absolute left-2 top-3 max-w-[calc(100%-16px)] truncate rounded-md border border-white/[0.06] bg-slate-950/55 px-2 py-1 text-[9px] font-medium text-slate-500 backdrop-blur-sm">
                <span className="text-slate-300/70">Depth {depth}</span>
                <span className="mx-1 text-slate-700">·</span>
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function CanvasWorkspace({
  mode,
  activeTool,
  nodes,
  edges,
  selectedWireType,
  editingNodeId,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onAddRing,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onDragOver,
  onDrop,
  onNodeDragStop,
  onMoveTreeChildren,
  onMoveRingGroup,
  onReconnect,
}: CanvasWorkspaceProps) {
  const lastDragPositionRef = useRef<{ x: number; y: number } | null>(null);
  const pointerSessionRef = useRef<WhiteboardPointerSession | null>(null);
  const canvasShellRef = useRef<HTMLDivElement | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [freeWirePreview, setFreeWirePreview] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [interaction, setInteraction] = useState<WhiteboardInteractionState>(
    createWhiteboardInteractionState,
  );
  const interactionRef = useRef(interaction);
  const [connectMessage, setConnectMessage] = useState("");
  const gestureModeRef = useRef<WhiteboardGestureMode>("idle");
  const viewport = useViewport();
  const selectedWireStyle = getWhiteboardWireStyle(selectedWireType);

  // SA-WB-NODE-DRAG-HANDLES — keep the current content-only drag zone on each card.
  const nodesWithDragHandles = useMemo(
    () => nodes.map((node) => (
      node.type === "whiteboard"
        ? { ...node, dragHandle: ".whiteboard-node-drag-area" }
        : node
    )),
    [nodes],
  );

  // SA-WB-INTERACTION-CONTROLLER — one place decides what each pointer press means.
  const clearConnection = useCallback(() => {
    const next = cancelWhiteboardConnection();
    interactionRef.current = next;
    setInteraction(next);
    setFreeWirePreview(null);
    paintConnectSource(canvasShellRef.current, null);
    paintConnectTarget(canvasShellRef.current, null);
  }, []);

  const findNodeElement = (nodeId: string): HTMLElement | null => {
    const elements = canvasShellRef.current?.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    return Array.from(elements ?? []).find(
      (element) => element.dataset.id === nodeId,
    ) ?? null;
  };


  // SA-WB-POINTER-START — the outside rim starts a wire; card content stays draggable.
  const handleDirectWirePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    if (event.button !== 0 || activeTool !== "select") return false;

    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) {
      return false;
    }

    const shell = canvasShellRef.current;
    const elements = shell?.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    if (!elements) return false;

    const hit = findNearestNodeRim(
      elements,
      event.clientX,
      event.clientY,
      EDGE_HIT_SIZE,
      viewport.zoom,
    );
    if (!hit) return false;

    const sourceNode = nodes.find((node) => node.id === hit.id);
    if (!getWhiteboardNodeCapabilities(sourceNode)?.canStartWire) return false;

    event.preventDefault();
    event.stopPropagation();
    pointerSessionRef.current = beginWhiteboardPointerSession({
      pointerId: event.pointerId,
      sourceNodeId: hit.id,
      sourceSide: hit.side,
      sourceOffset: hit.offset,
      sourceClientX: hit.anchorX,
      sourceClientY: hit.anchorY,
    });
    event.currentTarget.setPointerCapture(event.pointerId);

    const shellRect = shell.getBoundingClientRect();
    setFreeWirePreview({
      x1: hit.anchorX - shellRect.left,
      y1: hit.anchorY - shellRect.top,
      x2: event.clientX - shellRect.left,
      y2: event.clientY - shellRect.top,
    });
    return true;
  };

  // SA-WB-POINTER-MOVE — previews the wire while the captured pointer moves.
  const handleDirectWirePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    const current = pointerSessionRef.current;
    if (!current || current.pointerId !== event.pointerId) return false;

    const next = moveWhiteboardPointerSession(
      current,
      event.pointerId,
      event.clientX,
      event.clientY,
    );
    pointerSessionRef.current = next;

    const shell = canvasShellRef.current;
    if (!shell) return true;
    const shellRect = shell.getBoundingClientRect();
    setFreeWirePreview({
      x1: next.sourceClientX - shellRect.left,
      y1: next.sourceClientY - shellRect.top,
      x2: event.clientX - shellRect.left,
      y2: event.clientY - shellRect.top,
    });

    const elements = shell.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    const targetHit = findNearestNodeRim(
      elements,
      event.clientX,
      event.clientY,
      EDGE_HIT_SIZE,
      viewport.zoom,
    );
    const canTarget = targetHit
      && targetHit.id !== next.sourceNodeId
      && canCreateWhiteboardWire(next.sourceNodeId, targetHit.id, edges, nodes);
    paintConnectTarget(shell, canTarget ? targetHit.id : null);
    return true;
  };

  // SA-WB-POINTER-END — commit one validated wire, then release pointer capture.
  const handleDirectWirePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = finishWhiteboardPointerSession(
      pointerSessionRef.current,
      event.pointerId,
    );
    if (!session) return;

    pointerSessionRef.current = cancelWhiteboardPointerSession(
      pointerSessionRef.current,
      event.pointerId,
    );
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.preventDefault();
    event.stopPropagation();
    setFreeWirePreview(null);
    paintConnectTarget(canvasShellRef.current, null);

    const shell = canvasShellRef.current;
    const elements = shell?.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    const targetHit = elements
      ? findNearestNodeRim(
          elements,
          event.clientX,
          event.clientY,
          EDGE_HIT_SIZE,
          viewport.zoom,
        )
      : null;

    if (
      !targetHit
      || targetHit.id === session.sourceNodeId
      || !canCreateWhiteboardWire(
        session.sourceNodeId,
        targetHit.id,
        edges,
        nodes,
      )
    ) return;

    if (!getWhiteboardNodeCapabilities(
      nodes.find((node) => node.id === targetHit.id),
    )?.canReceiveWire) return;

    onConnect(
      {
        source: session.sourceNodeId,
        sourceHandle: "free-" + session.sourceSide,
        target: targetHit.id,
        targetHandle: targetHit.isSpine
          ? "spine-target-" + targetHit.side
          : "target-free-" + targetHit.side,
      },
      {
        source: { side: session.sourceSide, offset: session.sourceOffset },
        target: { side: targetHit.side, offset: targetHit.offset },
      },
    );
  };

  // SA-WB-POINTER-CANCEL — a cancelled gesture never changes the saved graph.
  const handleDirectWirePointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!pointerSessionRef.current
      || pointerSessionRef.current.pointerId !== event.pointerId) return;

    pointerSessionRef.current = cancelWhiteboardPointerSession(
      pointerSessionRef.current,
      event.pointerId,
    );
    setFreeWirePreview(null);
    paintConnectTarget(canvasShellRef.current, null);
  };

  useEffect(() => {
    clearConnection();
    setConnectMessage(activeTool === "connect"
      ? "Click a source block, then a target. Press Esc to cancel."
      : "");
  }, [activeTool, clearConnection]);

  // Escape gives users a clean way out of a half-finished connection.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape"
        || activeTool !== "connect"
        || !interactionRef.current.sourceNodeId
      ) return;
      const target = event.target as HTMLElement | null;
      const isTyping = target?.isContentEditable
        || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      if (isTyping) return;
      event.preventDefault();
      clearConnection();
      setConnectMessage("Connection cancelled.");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTool, clearConnection]);

  const handleCanvasPointerDownCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (handleDirectWirePointerDown(event)) return;
    if (event.button !== 0 || activeTool !== "connect") return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) {
      return;
    }

    const targetElement = target.closest<HTMLElement>(".react-flow__node[data-id]");
    if (!targetElement) {
      if (interactionRef.current.sourceNodeId) {
        clearConnection();
        setConnectMessage("Connection cancelled. Choose a source block to start again.");
      }
      return;
    }

    const targetId = targetElement.dataset.id;
    if (!targetId) return;

    // Connect mode owns this press, so React Flow cannot also drag or select.
    event.preventDefault();
    event.stopPropagation();

    const current = interactionRef.current;
    if (current.phase === "idle" || !current.sourceNodeId) {
      const sourceNode = nodes.find((node) => node.id === targetId);
      if (!getWhiteboardNodeCapabilities(sourceNode)?.canStartWire) {
        setConnectMessage("This block can receive a wire, but it cannot start one.");
        return;
      }
      const next = beginWhiteboardConnection(current, targetId);
      if (next.phase === "idle") {
        clearConnection();
        setConnectMessage("Connection cancelled.");
        return;
      }
      interactionRef.current = next;
      setInteraction(next);
      paintConnectSource(canvasShellRef.current, targetId);
      setConnectMessage("Source selected. Now click the block you want to connect to.");
      return;
    }

    const sourceId = current.sourceNodeId;
    if (sourceId === targetId) {
      clearConnection();
      setConnectMessage("Connection cancelled.");
      return;
    }
    if (!canCreateWhiteboardWire(sourceId, targetId, edges, nodes)) {
      setConnectMessage("These blocks cannot be connected. Choose another target.");
      return;
    }

    const sourceElement = findNodeElement(sourceId);
    if (!sourceElement) {
      clearConnection();
      setConnectMessage("The source block is no longer on the board. Start again.");
      return;
    }

    const sourceNode = nodes.find((node) => node.id === sourceId);
    const targetNode = nodes.find((node) => node.id === targetId);
    const sourceRect = sourceElement.getBoundingClientRect();
    const targetRect = targetElement.getBoundingClientRect();
    const isSpineTarget = Boolean(
      targetElement.querySelector(".whiteboard-spine-hit-area"),
    );
    const useStructureDefaults = selectedWireType === "structure"
      && sourceNode?.type === "whiteboard"
      && targetNode?.type === "whiteboard"
      && targetNode.data.kind !== "root"
      && targetNode.data.kind !== "ring";

    const sourceScreenAnchor = useStructureDefaults
      ? {
          side: "bottom" as const,
          offset: 0,
          clientX: sourceRect.left + sourceRect.width / 2,
          clientY: sourceRect.bottom,
        }
      : getFacingNodeAnchor(sourceRect, targetRect, viewport.zoom);
    const targetScreenAnchor = getFacingNodeAnchor(
      targetRect,
      sourceRect,
      viewport.zoom,
      isSpineTarget,
    );
    const sourceAnchor = {
      side: sourceScreenAnchor.side,
      offset: sourceScreenAnchor.offset,
    };
    const targetAnchor = {
      side: targetScreenAnchor.side,
      offset: targetScreenAnchor.offset,
    };

    onConnect(
      {
        source: sourceId,
        sourceHandle: "free-" + sourceAnchor.side,
        target: targetId,
        targetHandle: isSpineTarget
          ? "spine-target-" + targetAnchor.side
          : "target-free-" + targetAnchor.side,
      },
      { source: sourceAnchor, target: targetAnchor },
    );
    clearConnection();
    setConnectMessage("Connection added.");
  };

  const handleCanvasPointerMoveCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (handleDirectWirePointerMove(event)) return;
    const shell = canvasShellRef.current;
    const sourceId = interactionRef.current.sourceNodeId;
    if (activeTool !== "connect" || !sourceId || !shell) {
      paintConnectTarget(shell, null);
      return;
    }

    const sourceElement = findNodeElement(sourceId);
    if (!sourceElement) return;
    const sourceRect = sourceElement.getBoundingClientRect();
    const pointerRect = {
      left: event.clientX,
      right: event.clientX,
      top: event.clientY,
      bottom: event.clientY,
      width: 0,
      height: 0,
    } as DOMRect;
    const sourceNode = nodes.find((node) => node.id === sourceId);
    const isStructureWire = selectedWireType === "structure"
      && sourceNode?.type === "whiteboard";
    const anchor = isStructureWire
      ? {
          clientX: sourceRect.left + sourceRect.width / 2,
          clientY: sourceRect.bottom,
        }
      : getFacingNodeAnchor(sourceRect, pointerRect, viewport.zoom);
    const shellRect = shell.getBoundingClientRect();
    setFreeWirePreview({
      x1: anchor.clientX - shellRect.left,
      y1: anchor.clientY - shellRect.top,
      x2: event.clientX - shellRect.left,
      y2: event.clientY - shellRect.top,
    });

    const hoveredNode = (event.target as HTMLElement).closest<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    const hoveredId = hoveredNode?.dataset.id;
    paintConnectTarget(shell, hoveredId && hoveredId !== sourceId ? hoveredId : null);
  };

  const handleCanvasPointerLeave = () => {
    if (pointerSessionRef.current) return;
    setFreeWirePreview(null);
    paintConnectTarget(canvasShellRef.current, null);
  };

  // Space temporarily turns an empty-canvas drag into a hand tool.
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const element = target as HTMLElement | null;
      return Boolean(
        element?.isContentEditable
        || ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(element?.tagName ?? "")
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isTypingTarget(event.target)) return;
      event.preventDefault();
      setIsSpacePressed(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") setIsSpacePressed(false);
    };
    const handleWindowBlur = () => setIsSpacePressed(false);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  const handleNodeDragStart = (_event: unknown, node: WhiteboardFlowNode) => {
    gestureModeRef.current = tryLockWhiteboardGesture(gestureModeRef.current, "drag") ?? gestureModeRef.current;
    lastDragPositionRef.current = { ...node.position };
  };

  const handleNodeDrag = (_event: unknown, node: WhiteboardFlowNode) => {
    const previousPosition = lastDragPositionRef.current;
    if (previousPosition) {
      const delta = {
        x: node.position.x - previousPosition.x,
        y: node.position.y - previousPosition.y,
      };
      if (Math.abs(delta.x) > 0.1 || Math.abs(delta.y) > 0.1) {
        if (getWhiteboardNodeCapabilities(node)?.movement === "vertical") {
          onMoveRingGroup(
            node.id,
            mode === "nextjs" ? { x: 0, y: delta.y } : delta,
          );
        } else {
          onMoveTreeChildren(node.id, delta);
        }
      }
    }
    lastDragPositionRef.current = { ...node.position };
  };

  const handleNodeDragStop = (_event: unknown, node: WhiteboardFlowNode) => {
    gestureModeRef.current = releaseWhiteboardGesture();
    onNodeDragStop(node);
    lastDragPositionRef.current = null;
  };

  return (
    <div
      data-component-id="SA-WB-CANVAS-WORKSPACE"
      data-inspector-name="Infinite whiteboard with direct border connections"
      ref={canvasShellRef}
      className="whiteboard-flow-shell"
      onPointerDownCapture={handleCanvasPointerDownCapture}
      onPointerMoveCapture={handleCanvasPointerMoveCapture}
      onPointerUpCapture={handleDirectWirePointerUp}
      onPointerCancelCapture={handleDirectWirePointerCancel}
      onPointerLeave={handleCanvasPointerLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <WhiteboardNodeActionsContext.Provider
        value={{ mode, editingNodeId, onStartRename, onCommitRename, onCancelRename, onAddRing }}
      >
        {/* SA-WB-DIRECT-CANVAS-PAN — two-finger scroll pans; pinch changes zoom. */}
        <ReactFlow<WhiteboardFlowNode, Edge>
          nodes={nodesWithDragHandles}
          edges={edges}
          nodeTypes={WHITEBOARD_NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStart={handleNodeDragStart}
          onNodeDrag={handleNodeDrag}
          onNodeDragStop={handleNodeDragStop}
          onReconnect={onReconnect}
          style={{ width: "100%", height: "100%" }}
          minZoom={0.16}
          maxZoom={2}
          panOnDrag={isSpacePressed ? [0, 1] : [1]}
          panOnScroll
          panOnScrollSpeed={0.8}
          zoomOnScroll={false}
          zoomOnPinch
          zoomOnDoubleClick={false}
          nodesDraggable={activeTool === "select"}
          nodeDragThreshold={5}
          autoPanOnNodeDrag
          autoPanOnConnect
          autoPanOnSelection
          autoPanSpeed={12}
          connectOnClick={false}
          nodesConnectable={false}
          edgesReconnectable={activeTool === "select"}
          elementsSelectable={activeTool === "select"}
          edgesFocusable={activeTool === "select"}
          selectionOnDrag={activeTool === "select"}
          selectionMode={SelectionMode.Partial}
          multiSelectionKeyCode="Shift"
          selectionKeyCode="Shift"
          connectionMode={ConnectionMode.Loose}
          deleteKeyCode={["Backspace", "Delete"]}
          defaultEdgeOptions={{
            type: selectedWireStyle.edgeType,
            selectable: true,
            focusable: true,
            interactionWidth: 12,
            style: {
              stroke: selectedWireStyle.color,
              strokeWidth: selectedWireStyle.strokeWidth,
              strokeOpacity: 0.95,
            },
          }}
          connectionLineStyle={{
            stroke: selectedWireStyle.color,
            strokeWidth: selectedWireStyle.strokeWidth,
          }}
          className={[
            "whiteboard-flow",
            isSpacePressed ? "whiteboard-flow--space-pan" : "",
            activeTool === "connect" ? "whiteboard-flow--connect" : "",
          ].filter(Boolean).join(" ")}
        >
          {mode === "nextjs" && <DepthSwimlanes nodes={nodes} />}
          <Background color="rgba(148,163,184,.16)" gap={24} size={1} />
          <MiniMap
            className="whiteboard-minimap"
            position="top-right"
            pannable
            zoomable
            nodeColor="#64748b"
            maskColor="rgba(2, 6, 23, 0.55)"
            style={{
              marginTop: 66,
              marginRight: 12,
              width: 148,
              height: 96,
              background: "rgba(15, 23, 42, 0.88)",
              border: "1px solid rgba(148, 163, 184, 0.18)",
              borderRadius: 12,
            }}
          />
          {mode === "universal" && nodes.length === 0 && (
            <Panel position="top-center" className="pointer-events-none mt-20">
              <div className="rounded-xl border border-dashed border-slate-600/70 bg-slate-950/70 px-5 py-4 text-center shadow-xl backdrop-blur">
                <p className="text-sm font-semibold text-slate-200">Your canvas is clear.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Click a block in the toolbox or drag it onto the canvas.
                </p>
              </div>
            </Panel>
          )}
          <Panel position="bottom-center" className="pointer-events-none !mb-3">
            <div
              aria-live="polite"
              className="rounded-full border border-white/[0.08] bg-slate-950/80 px-3 py-1.5 text-center text-[9px] text-slate-300 shadow-lg backdrop-blur-sm"
            >
              {activeTool === "connect"
                ? connectMessage || "Click a source block, then click its target. Press Esc to cancel."
                : "Click to select · Drag a block to move · Drag empty space to select · Space + drag to pan"}
            </div>
          </Panel>
          {mode === "nextjs" && (
            <Panel position="top-left" className="pointer-events-none">
              <div className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-[10px] text-slate-500 backdrop-blur">
                NEXT.JS STARTER <span className="mx-1 text-cyan-400">/</span>
                MOVE · RENAME · DELETE
              </div>
            </Panel>
          )}
        </ReactFlow>
        {freeWirePreview && (
          <svg className="whiteboard-free-wire-preview" aria-hidden="true">
            <path
              d={getFreeWirePreviewPath(freeWirePreview, selectedWireType)}
              style={{
                stroke: selectedWireStyle.color,
                strokeWidth: selectedWireStyle.strokeWidth,
              }}
            />
          </svg>
        )}
      </WhiteboardNodeActionsContext.Provider>
    </div>
  );
}
