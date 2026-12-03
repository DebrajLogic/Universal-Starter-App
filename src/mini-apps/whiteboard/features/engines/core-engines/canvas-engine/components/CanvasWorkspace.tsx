"use client";

// ============================================================================
// WB-CANVAS-WORKSPACE
// Keeps the board feeling like paper: move blocks, select groups, and connect
// from their borders. Engines own gestures; the graph store owns saved state.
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
import {
  releaseWhiteboardGesture,
  tryLockWhiteboardGesture,
} from "../../../interaction-engine";
import type {
  WhiteboardActiveTool,
  WhiteboardGestureMode,
} from "../../../interaction-engine";
import { useWhiteboardConnectInteraction } from "../../../interaction-engine";
import { useWhiteboardPointerWire } from "../../../pointer-engine";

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
  const canvasShellRef = useRef<HTMLDivElement | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [freeWirePreview, setFreeWirePreview] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const gestureModeRef = useRef<WhiteboardGestureMode>("idle");
  const viewport = useViewport();
  const selectedWireStyle = getWhiteboardWireStyle(selectedWireType);

  // SA-WB-POINTER-ENGINE — the canvas forwards events; Pointer owns direct wire gestures.
  const directWirePointer = useWhiteboardPointerWire({
    shellRef: canvasShellRef,
    nodes,
    edges,
    activeTool,
    selectedWireType,
    zoom: viewport.zoom,
    onConnect,
    onPreviewChange: setFreeWirePreview,
  });

  // SA-WB-INTERACTION-ENGINE — Interaction owns the two-click Connect tool.
  const connectInteraction = useWhiteboardConnectInteraction({
    shellRef: canvasShellRef,
    activeTool,
    nodes,
    edges,
    selectedWireType,
    zoom: viewport.zoom,
    onConnect,
    onPreviewChange: setFreeWirePreview,
  });

  // SA-WB-NODE-DRAG-HANDLES — keep the current content-only drag zone on each card.
  const nodesWithDragHandles = useMemo(
    () => nodes.map((node) => (
      node.type === "whiteboard"
        ? { ...node, dragHandle: ".whiteboard-node-drag-area" }
        : node
    )),
    [nodes],
  );

  const handleCanvasPointerDownCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (directWirePointer.onPointerDown(event)) return;
    connectInteraction.onPointerDown(event);
  };

  const handleCanvasPointerMoveCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (directWirePointer.onPointerMove(event)) return;
    connectInteraction.onPointerMove(event);
  };

  const handleCanvasPointerLeave = () => {
    if (directWirePointer.hasActiveSession()) return;
    directWirePointer.onPointerLeave();
    connectInteraction.onPointerLeave();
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
      onPointerUpCapture={directWirePointer.onPointerUp}
      onPointerCancelCapture={directWirePointer.onPointerCancel}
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
                ? connectInteraction.message || "Click a source block, then click its target. Press Esc to cancel."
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
