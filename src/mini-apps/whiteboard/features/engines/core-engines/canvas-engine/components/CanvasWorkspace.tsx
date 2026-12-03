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
  useEffect,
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
import {
  findNearestNodeRim,
  getNearestEdgeAnchor,
  getNearestSpineAnchor,
  WHITEBOARD_EDGE_HIT_SIZE,
} from "../../../interaction-engine/hit-test/hit-test.engine";
import { moveMagneticAnchor, paintRimHover } from "../../../interaction-engine/visual-feedback/interaction-feedback.engine";
import { canCreateWhiteboardWire } from "../../../connection-engine/wire-gatekeeper.engine";
import type { WhiteboardGestureMode } from "../../../interaction-engine/gesture-control/gesture.types";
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

const EDGE_TYPES: EdgeTypes = {
  structureWire: StructureWireEdge,
  functionWire: FunctionWireEdge,
  otherWire: OtherWireEdge,
  rubberBand: FunctionWireEdge,
};
const getNearestEdge = getNearestEdgeAnchor;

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
  const canvasShellRef = useRef<HTMLDivElement | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [freeWirePreview, setFreeWirePreview] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const magneticAnchorRef = useRef<HTMLDivElement | null>(null);
  const gestureModeRef = useRef<WhiteboardGestureMode>("idle");
  const viewport = useViewport();
  const selectedWireStyle = getWhiteboardWireStyle(selectedWireType);

  // SA-WB-FREE-WIRE-GESTURE — separates border wiring from interior dragging.
  const handleStartFreeWire = (
    sourceId: string,
    event: ReactPointerEvent<HTMLElement>,
    sourceElement: HTMLElement = event.currentTarget,
  ) => {
    if (event.button !== 0) return;
    const sourceNode = nodes.find((node) => node.id === sourceId);
    if (!getWhiteboardNodeCapabilities(sourceNode)?.canStartWire) return;
    const lockedMode = tryLockWhiteboardGesture(gestureModeRef.current, "wire");
    if (!lockedMode) return;
    const sourceRect = sourceElement.getBoundingClientRect();
    const isSpineSource = sourceElement.classList.contains("whiteboard-spine-hit-area")
      || Boolean(sourceElement.querySelector(".whiteboard-spine-hit-area"));
    const sourceAnchor = isSpineSource
      ? getNearestSpineAnchor(sourceRect, event.clientX, event.clientY, viewport.zoom, WHITEBOARD_EDGE_HIT_SIZE)
      : getNearestEdge(sourceRect, event.clientX, event.clientY, viewport.zoom, WHITEBOARD_EDGE_HIT_SIZE);
    if (!sourceAnchor) return;
    gestureModeRef.current = lockedMode;
    event.preventDefault();
    event.stopPropagation();
    const shellRect = canvasShellRef.current?.getBoundingClientRect();
    const originX = shellRect ? event.clientX - shellRect.left : event.clientX;
    const originY = shellRect ? event.clientY - shellRect.top : event.clientY;
    setFreeWirePreview({ x1: originX, y1: originY, x2: originX, y2: originY });

    const move = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== event.pointerId) return;
      const rect = canvasShellRef.current?.getBoundingClientRect();
      setFreeWirePreview({
        x1: originX,
        y1: originY,
        x2: rect ? moveEvent.clientX - rect.left : moveEvent.clientX,
        y2: rect ? moveEvent.clientY - rect.top : moveEvent.clientY,
      });
    };
    const cancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId !== event.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      gestureModeRef.current = releaseWhiteboardGesture();
      setFreeWirePreview(null);
    };
    const finish = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== event.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      gestureModeRef.current = "drop";
      setFreeWirePreview(null);
      const targetHit = findNearestNodeRim(
        canvasShellRef.current?.querySelectorAll<HTMLElement>(".react-flow__node[data-id]") ?? [],
        upEvent.clientX,
        upEvent.clientY,
        WHITEBOARD_EDGE_HIT_SIZE,
        viewport.zoom,
      );
      if (!targetHit || !canCreateWhiteboardWire(sourceId, targetHit.id, edges, nodes)) {
        gestureModeRef.current = "idle";
        return;
      }
      const targetAnchor = { side: targetHit.side, offset: targetHit.offset };
      onConnect(
        {
          source: sourceId,
          sourceHandle: "free-" + sourceAnchor.side,
          target: targetHit.id,
          targetHandle: targetHit.isSpine
            ? "spine-target-" + targetAnchor.side
            : "target-free-" + targetAnchor.side,
        },
        { source: sourceAnchor, target: targetAnchor },
      );
      gestureModeRef.current = "idle";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
  };

  // SA-WB-POINTER-HIT-TEST — checks the visible border's 14px inner and outer grab zone.
  const handleCanvasPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) return;

    const hit = findNearestNodeRim(
      canvasShellRef.current?.querySelectorAll<HTMLElement>(".react-flow__node[data-id]") ?? [],
      event.clientX,
      event.clientY,
      WHITEBOARD_EDGE_HIT_SIZE,
      viewport.zoom,
    );
    const hitNode = hit ? nodes.find((node) => node.id === hit.id) : undefined;
    if (!hit || !getWhiteboardNodeCapabilities(hitNode)?.canStartWire) return;

    event.preventDefault();
    event.stopPropagation();
    handleStartFreeWire(hit.id, event, hit.surface);
  };

  const handleCanvasPointerMoveCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const shell = canvasShellRef.current;
    if (!shell) return;
    const hit = findNearestNodeRim(
      shell.querySelectorAll<HTMLElement>(".react-flow__node[data-id]"),
      event.clientX,
      event.clientY,
      WHITEBOARD_EDGE_HIT_SIZE,
      viewport.zoom,
    );
    paintRimHover(hit);
    moveMagneticAnchor(magneticAnchorRef.current, hit, shell.getBoundingClientRect());
  };

  const handleCanvasPointerLeave = () => {
    paintRimHover(null);
    if (magneticAnchorRef.current) magneticAnchorRef.current.style.opacity = "0";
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
    gestureModeRef.current = "idle";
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
      onPointerLeave={handleCanvasPointerLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div
        ref={magneticAnchorRef}
        data-component-id="SA-WB-MAGNETIC-ANCHOR-DOT"
        data-inspector-name="Magnetic connection point follows the nearest block rim"
        aria-hidden="true"
        className="whiteboard-magnetic-anchor-dot"
      />
      <WhiteboardNodeActionsContext.Provider
        value={{ mode, editingNodeId, onStartRename, onCommitRename, onCancelRename, onAddRing, onStartFreeWire: handleStartFreeWire }}
      >
        {/* SA-WB-DIRECT-CANVAS-PAN — two-finger scroll pans; pinch changes zoom. */}
        <ReactFlow<WhiteboardFlowNode, Edge>
          nodes={nodes}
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
          nodesDraggable
          nodeDragHandle=".whiteboard-node-drag-area"
          autoPanOnNodeDrag
          autoPanOnConnect
          autoPanOnSelection
          autoPanSpeed={12}
          connectOnClick
          nodesConnectable
          edgesReconnectable
          elementsSelectable
          edgesFocusable
          selectionOnDrag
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
          className={isSpacePressed ? "whiteboard-flow whiteboard-flow--space-pan" : "whiteboard-flow"}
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
            <div className="rounded-full border border-white/[0.08] bg-slate-950/75 px-3 py-1.5 text-center text-[9px] text-slate-500 shadow-lg backdrop-blur-sm">
              Drag blocks to move <span className="mx-1 text-slate-700">·</span>
              Drag empty space to select <span className="mx-1 text-slate-700">·</span>
              Space + drag to pan <span className="mx-1 text-slate-700">·</span>
              Scroll to pan <span className="mx-1 text-slate-700">·</span>
              Pinch to zoom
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
