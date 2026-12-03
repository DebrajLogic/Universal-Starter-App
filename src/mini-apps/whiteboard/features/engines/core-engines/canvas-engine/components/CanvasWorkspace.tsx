"use client";

// ============================================================================
// WB-CANVAS-WORKSPACE
// Keeps the board feeling like paper: move blocks, select groups, and connect
// from their borders without switching tools. The view owns all saved state.
// ============================================================================
import { motion } from "motion/react";
import {
  Background,
  ConnectionMode,
  Handle,
  MiniMap,
  SelectionMode,
  Panel,
  Position,
  ReactFlow,
  useViewport,
} from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
  NodeProps,
  NodeTypes,
  EdgeTypes,
} from "@xyflow/react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { DragEvent, PointerEvent as ReactPointerEvent } from "react";
import {
  Braces,
  GripHorizontal,
  Code2,
  Component,
  Database,
  File,
  Folder,
  Layers3,
  StickyNote,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { RubberBandEdge } from "./RubberBandEdge";
import { findNearestNodeRim, getNearestEdgeAnchor, getNearestSpineAnchor } from "../../../interaction-engine/hit-test/hit-test.engine";
import { moveMagneticAnchor, paintRimHover } from "../../../interaction-engine/visual-feedback/interaction-feedback.engine";
import { canCreateWhiteboardWire } from "../../../connection-engine/wire-gatekeeper.engine";
import type { WhiteboardGestureMode } from "../../../interaction-engine/gesture-control/gesture.types";
import { releaseWhiteboardGesture, tryLockWhiteboardGesture } from "../../../interaction-engine/gesture-control/gesture-control.engine";

import type {
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardSpineData,
  WhiteboardEdgeAnchors,
} from "../../../../node-system/node.types";
import {
  NEXTJS_DEPTH_LANE_BASE_X,
  NEXTJS_DEPTH_LANE_STEP,
  NEXTJS_DEPTH_LANE_WIDTH,
} from "../../../../node-system/nextjs-board.preset";

interface CanvasWorkspaceProps {
  mode: WhiteboardMode;
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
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

const NODE_ICONS: Record<WhiteboardNodeData["kind"], LucideIcon> = {
  root: Braces,
  section: Layers3,
  note: StickyNote,
  folder: Folder,
  page: File,
  component: Component,
  api: Workflow,
  database: Database,
  route: Workflow,
  view: File,
  feature: Code2,
  engine: Workflow,
  shared: Layers3,
  container: Layers3,
  ring: GripHorizontal,
};

const NODE_TONES: Record<WhiteboardNodeData["kind"], string> = {
  root: "border-cyan-200 bg-cyan-900/95",
  section: "border-indigo-300 bg-indigo-900/95",
  note: "border-amber-200 bg-amber-900/95",
  folder: "border-sky-200 bg-sky-900/95",
  page: "border-violet-200 bg-violet-900/95",
  component: "border-fuchsia-200 bg-fuchsia-900/95",
  api: "border-emerald-200 bg-emerald-900/95",
  database: "border-orange-200 bg-orange-900/95",
  route: "border-sky-200 bg-sky-900/95",
  view: "border-violet-200 bg-violet-900/95",
  feature: "border-fuchsia-200 bg-fuchsia-900/95",
  engine: "border-emerald-200 bg-emerald-900/95",
  shared: "border-amber-200 bg-amber-900/95",
  container: "border-cyan-200/80 bg-cyan-900/45",
  ring: "border-lime-300 bg-lime-400/10 text-lime-100",
};

// SA-WB-NEXTJS-FOLDER-TONES — colors only names people commonly use in Next.js apps.
const FOLDER_TONES: Record<string, string> = {
  app: "border-blue-200/90 bg-blue-500/30 text-blue-50",
  pages: "border-blue-200/90 bg-blue-500/30 text-blue-50",
  public: "border-cyan-200/90 bg-cyan-500/30 text-cyan-50",
  src: "border-indigo-200/90 bg-indigo-500/30 text-indigo-50",
  components: "border-violet-200/90 bg-violet-500/30 text-violet-50",
  views: "border-sky-200/90 bg-sky-500/30 text-sky-50",
  features: "border-purple-200/90 bg-purple-500/30 text-purple-50",
  shared: "border-emerald-200/90 bg-emerald-500/30 text-emerald-50",
  ui: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  hooks: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  services: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  api: "border-rose-200/90 bg-rose-500/30 text-rose-50",
  lib: "border-slate-200/90 bg-slate-500/30 text-slate-50",
  utils: "border-slate-200/90 bg-slate-500/30 text-slate-50",
  types: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  styles: "border-pink-200/90 bg-pink-500/30 text-pink-50",
  assets: "border-cyan-200/90 bg-cyan-500/30 text-cyan-50",
  config: "border-stone-200/90 bg-stone-500/30 text-stone-50",
  engines: "border-indigo-200/90 bg-indigo-500/30 text-indigo-50",
  tests: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  test: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  node_modules: "border-stone-200/90 bg-stone-500/30 text-stone-50",
  ".next": "border-slate-200/90 bg-slate-500/30 text-slate-50",
  constants: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  context: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  providers: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  validators: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  migrations: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  __tests__: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  data: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  actions: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  layouts: "border-violet-200/90 bg-violet-500/30 text-violet-50",
  schemas: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  middleware: "border-rose-200/90 bg-rose-500/30 text-rose-50",
};

function getNextJsFolderTone(data: WhiteboardNodeData): string {
  if (data.folderTone && FOLDER_TONES[data.folderTone]) {
    return FOLDER_TONES[data.folderTone];
  }

  const folderName = data.title.trim().replace(/\/+$/, "").split("/").pop()?.toLowerCase() ?? "";
  return FOLDER_TONES[folderName] ?? "border-slate-300/80 bg-slate-700/90 text-slate-50";
}

interface WhiteboardNodeActions {
  mode: WhiteboardMode;
  editingNodeId: string | null;
  onStartRename: (id: string) => void;
  onCommitRename: (id: string, title: string) => void;
  onCancelRename: () => void;
  onAddRing: () => void;
  onStartFreeWire: (id: string, event: ReactPointerEvent<HTMLElement>) => void;
}

const WhiteboardNodeActionsContext = createContext<WhiteboardNodeActions | null>(null);

/** SA-WB-CONTINUOUS-EDGE-ANCHORS — invisible anchors keep wires attached while the pointer chooses the exact point. */
function NodeFreeEdgeAnchors({ targetOnly = false }: { targetOnly?: boolean }) {
  const sides = [
    { side: "left", position: Position.Left },
    { side: "right", position: Position.Right },
    { side: "top", position: Position.Top },
    { side: "bottom", position: Position.Bottom },
  ] as const;
  const legacyAnchors = [
    { id: "target-left-50", type: "target" as const, position: Position.Left },
    { id: "source-right-50", type: "source" as const, position: Position.Right },
    { id: "target-top-50", type: "target" as const, position: Position.Top },
    { id: "source-bottom-50", type: "source" as const, position: Position.Bottom },
  ];
  return (
    <div data-component-id="SA-WB-FREE-EDGE-ANCHORS" data-inspector-name="Hidden source and target anchors for block connections" className="contents">
      {!targetOnly && sides.map((item) => (
        <Handle key={"free-" + item.side} id={"free-" + item.side} type="source" position={item.position} className="whiteboard-free-anchor-handle" />
      ))}
      {sides.map((item) => (
        <Handle key={"target-free-" + item.side} id={"target-free-" + item.side} type="target" position={item.position} className="whiteboard-free-anchor-handle" />
      ))}
      {!targetOnly && legacyAnchors.map((anchor) => (
        <Handle key={anchor.id} id={anchor.id} type={anchor.type} position={anchor.position} className="whiteboard-free-anchor-handle" />
      ))}
    </div>
  );
}

const EDGE_HIT_SIZE = 10;
const getNearestEdge = getNearestEdgeAnchor;

function updateNodeHoverZone(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.dataset.hoverZone = getNearestEdge(
    event.currentTarget.getBoundingClientRect(),
    event.clientX,
    event.clientY,
    1,
    EDGE_HIT_SIZE,
  ) ? "edge" : "inside";
}

/** SA-WB-FLOW-NODE — lets people rename, move, connect, and group each block. */
function WhiteboardFlowNode({ id, data, selected }: NodeProps) {
  const nodeData = data as WhiteboardNodeData;
  const actions = useContext(WhiteboardNodeActionsContext);
  const [draftTitle, setDraftTitle] = useState(nodeData.title);
  const shouldCommitRename = useRef(true);
  const isEditing = actions?.editingNodeId === id;

  useEffect(() => {
    if (!isEditing) return;
    setDraftTitle(nodeData.title);
    shouldCommitRename.current = true;
  }, [isEditing, nodeData.title]);

  const commitRename = () => {
    if (!shouldCommitRename.current) {
      shouldCommitRename.current = true;
      return;
    }
    actions?.onCommitRename(id, draftTitle.trim() || nodeData.title);
  };

  const Icon = NODE_ICONS[nodeData.kind] ?? File;
  const isRoot = nodeData.kind === "root";
  const isContainer = nodeData.kind === "container";
  const isRing = nodeData.kind === "ring";
  const isNextJsModule = actions?.mode === "nextjs"
    && !isRoot && !isContainer && !isRing;
  const isNextJsFolder = isNextJsModule && nodeData.kind === "folder";
  const nextJsTone = isNextJsFolder
    ? getNextJsFolderTone(nodeData)
    : "border-slate-300/80 bg-slate-700/90 text-slate-50";

  if (isContainer) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        data-component-id="SA-WB-GROUP-CONTAINER"
        data-inspector-name="Movable container holding selected blocks"
        onPointerDown={(event) => actions?.onStartFreeWire(id, event)}
        onPointerMove={updateNodeHoverZone}
        onPointerLeave={(event) => { delete event.currentTarget.dataset.hoverZone; }}
        className={
          "whiteboard-node-card whiteboard-node-drag-area relative h-full w-full rounded-2xl border border-dashed shadow-xl backdrop-blur-sm " +
          NODE_TONES.container +
          (selected ? " ring-2 ring-cyan-300/80" : "")
        }
      >
        <div className="whiteboard-node-drag-area flex items-center gap-2 border-b border-cyan-300/15 px-3 py-2">
          <Layers3 size={14} className="shrink-0 text-cyan-200" />
          {isEditing ? (
            <input
              autoFocus
              aria-label="Rename container"
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  shouldCommitRename.current = false;
                  actions?.onCancelRename();
                }
              }}
              onBlur={commitRename}
              className="nodrag w-full rounded border border-cyan-300/70 bg-slate-950 px-1.5 py-1 text-xs text-white outline-none"
            />
          ) : (
            <p
              title="Double-click to rename container"
              onDoubleClick={(event) => {
                event.stopPropagation();
                actions?.onStartRename(id);
              }}
              className="cursor-text truncate text-xs font-semibold text-cyan-50"
            >
              {nodeData.title}
            </p>
          )}
          <span className="ml-auto whitespace-nowrap text-[9px] text-cyan-100/50">
            {nodeData.subtitle}
          </span>
        </div>
        <NodeFreeEdgeAnchors targetOnly={isRing} />
      </motion.div>
    );
  }

  return (
    <motion.div
      title={isRing ? "Spacer: drag vertically to move the connected group" : undefined}
      initial={{ opacity: 0, scale: 0.96, y: 5 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      data-component-id={"SA-WB-NODE-" + nodeData.kind.toUpperCase()}
      data-inspector-name={"Whiteboard " + nodeData.kind + " block"}
      onPointerDown={(event) => actions?.onStartFreeWire(id, event)}
      onPointerMove={updateNodeHoverZone}
      onPointerLeave={(event) => { delete event.currentTarget.dataset.hoverZone; }}
      className={
        "whiteboard-node-card whiteboard-node-drag-area relative border shadow-lg transition-all " +
        (isRoot
          ? "flex h-[132px] w-[132px] flex-col items-center justify-center rounded-full px-3 text-center "
          : isRing
            ? "flex h-[20px] w-[44px] items-center justify-center rounded-full border-2 border-dashed px-0 text-center "
            : isNextJsFolder
            ? "flex h-[34px] w-[210px] items-center rounded-full px-3 py-1 "
            : isNextJsModule
              ? "flex h-[44px] w-[210px] items-center rounded-full px-3 py-1.5 "
              : "min-w-[150px] max-w-[170px] rounded-lg px-2.5 py-2 ") +
        (isNextJsModule ? nextJsTone : NODE_TONES[nodeData.kind]) +
        (isNextJsModule ? " opacity-100 hover:brightness-110 " : "") +
        (selected
          ? " z-10 ring-[3px] ring-cyan-300 ring-offset-2 ring-offset-[#0b0e14] shadow-[0_0_24px_rgba(34,211,238,.32)]"
          : " hover:border-slate-300/70")
      }
    >
      <div className={
        isRoot || isRing
          ? "flex flex-col items-center gap-1"
          : isNextJsModule
            ? "whiteboard-node-drag-area flex min-w-0 w-full items-center gap-2"
            : "whiteboard-node-drag-area flex min-w-0 items-center gap-2"
      }>
        <span className={
          "flex shrink-0 items-center justify-center " +
          (isRoot
            ? "h-8 w-8 rounded-full bg-black/25 text-cyan-100"
            : isRing
              ? "flex h-4 w-4 items-center justify-center text-lime-100"
              : isNextJsModule
                ? "h-5 w-5 rounded-full bg-black/20 text-current"
                : "h-7 w-7 rounded-md bg-black/25 text-cyan-100")
        }>
          <Icon size={isRoot ? 17 : isRing ? 12 : 14} />
        </span>
        <div className={isRoot ? "w-full min-w-0" : isRing ? "hidden" : "min-w-0 flex-1"}>
          {isEditing ? (
            <input
              autoFocus
              aria-label="Rename block"
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  shouldCommitRename.current = false;
                  actions?.onCancelRename();
                }
              }}
              onBlur={commitRename}
              className="nodrag w-full rounded border border-cyan-300/70 bg-slate-950 px-1.5 py-1 text-xs text-white outline-none"
            />
          ) : (
            <p
              title="Double-click to rename"
              onDoubleClick={(event) => {
                event.stopPropagation();
                actions?.onStartRename(id);
              }}
              className={
                "cursor-text truncate " +
                (isNextJsModule
                  ? "text-[13px] font-semibold leading-5 text-current"
                  : "text-sm font-semibold leading-5 text-slate-50")
              }
            >
              {nodeData.title}
            </p>
          )}
          {!isNextJsModule && !isRing && nodeData.subtitle && (
            <p className="mt-0.5 truncate text-[11px] leading-4 text-slate-200/90">
              {nodeData.subtitle}
            </p>
          )}
        </div>
      </div>
      {isRoot && (
        <button
          type="button"
          data-component-id="SA-WB-ROOT-ADD-SPACER"
          data-inspector-name="Add a movable spacer on the root line"
          aria-label="Add group spacer"
          title="Add a spacer to park connected components together"
          onClick={(event) => {
            event.stopPropagation();
            actions?.onAddRing();
          }}
          className="nodrag nopan absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-lime-300/40 bg-slate-950 px-2 py-1 text-[9px] font-semibold text-lime-100 shadow-lg transition hover:bg-lime-950"
        >
          <GripHorizontal size={11} />
          + Spacer
        </button>
      )}
      <NodeFreeEdgeAnchors />
    </motion.div>
  );
}

/** SA-WB-ARCHITECTURE-SPINE — keeps the root directory visible and connectable at every level. */
function WhiteboardSpineNode({ id, data }: NodeProps) {
  const spineData = data as WhiteboardSpineData;
  const actions = useContext(WhiteboardNodeActionsContext);

  return (
    <div
      data-component-id="SA-WB-ARCHITECTURE-SPINE"
      data-inspector-name={spineData.title}
      className="relative h-full w-full whiteboard-spine-hit-area"
      onPointerDown={isRing ? undefined : (event) => actions?.onStartFreeWire(id, event)}
      onPointerMove={updateNodeHoverZone}
      onPointerLeave={(event) => { delete event.currentTarget.dataset.hoverZone; }}
    >
      <div className="whiteboard-spine-visible-line absolute inset-y-0 left-1/2 w-[4px] -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(56,189,248,.55)]" />
      {spineData.handles.map((handle) => (
        <Handle
          key={handle.id}
          type={handle.type ?? "source"}
          position={handle.side === "left" ? Position.Left : Position.Right}
          id={handle.id}
          style={{
            top: handle.top + "%",
            left: handle.side === "left" ? 0 : undefined,
            right: handle.side === "right" ? 0 : undefined,
          }}
          className="whiteboard-spine-attachment-handle"
        />
      ))}
      <Handle id="spine-target-left" type="target" position={Position.Left} style={{ left: "0", top: "50%" }} className="whiteboard-free-anchor-handle" />
      <Handle id="spine-target-right" type="target" position={Position.Right} style={{ right: "0", top: "50%" }} className="whiteboard-free-anchor-handle" />
    </div>
  );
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

const NODE_TYPES: NodeTypes = {
  whiteboard: WhiteboardFlowNode,
  spine: WhiteboardSpineNode,
};

const EDGE_TYPES: EdgeTypes = {
  rubberBand: RubberBandEdge,
};

export function CanvasWorkspace({
  mode,
  nodes,
  edges,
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

  // SA-WB-FREE-WIRE-GESTURE — separates border wiring from interior dragging.
  const handleStartFreeWire = (
    sourceId: string,
    event: ReactPointerEvent<HTMLElement>,
    sourceElement: HTMLElement = event.currentTarget,
  ) => {
    if (event.button !== 0) return;
    const sourceNode = nodes.find((node) => node.id === sourceId);
    if (
      sourceNode?.type === "spine"
      || (sourceNode?.type === "whiteboard" && sourceNode.data.kind === "ring")
    ) return;
    const lockedMode = tryLockWhiteboardGesture(gestureModeRef.current, "wire");
    if (!lockedMode) return;
    const sourceRect = sourceElement.getBoundingClientRect();
    const isSpineSource = sourceElement.classList.contains("whiteboard-spine-hit-area")
      || Boolean(sourceElement.querySelector(".whiteboard-spine-hit-area"));
    const sourceAnchor = isSpineSource
      ? getNearestSpineAnchor(sourceRect, event.clientX, event.clientY, viewport.zoom, EDGE_HIT_SIZE)
      : getNearestEdge(sourceRect, event.clientX, event.clientY, viewport.zoom, EDGE_HIT_SIZE);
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
        EDGE_HIT_SIZE,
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

  // SA-WB-POINTER-HIT-TEST — checks the full canvas rim, including the 10px outside zone.
  const handleCanvasPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) return;

    const hit = findNearestNodeRim(
      canvasShellRef.current?.querySelectorAll<HTMLElement>(".react-flow__node[data-id]") ?? [],
      event.clientX,
      event.clientY,
      EDGE_HIT_SIZE,
      viewport.zoom,
    );
    if (!hit || hit.isSpine || hit.isRing) return;

    event.preventDefault();
    event.stopPropagation();
    handleStartFreeWire(hit.id, event, hit.element);
  };

  const handleCanvasPointerMoveCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const shell = canvasShellRef.current;
    if (!shell) return;
    const hit = findNearestNodeRim(
      shell.querySelectorAll<HTMLElement>(".react-flow__node[data-id]"),
      event.clientX,
      event.clientY,
      EDGE_HIT_SIZE,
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
        if (node.type === "whiteboard" && node.data.kind === "ring") {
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
          nodeTypes={NODE_TYPES}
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
          panOnScrollMode="free"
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
            type: "rubberBand",
            selectable: true,
            focusable: true,
            interactionWidth: 12,
            style: { stroke: "#38bdf8", strokeWidth: 3, strokeOpacity: 0.95 },
          }}
          connectionLineStyle={{ stroke: "#67e8f9", strokeWidth: 3 }}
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
              d={(() => {
                const distance = Math.hypot(freeWirePreview.x2 - freeWirePreview.x1, freeWirePreview.y2 - freeWirePreview.y1);
                const pull = Math.max(32, Math.min(150, distance * 0.38));
                const direction = freeWirePreview.x2 >= freeWirePreview.x1 ? 1 : -1;
                return "M " + freeWirePreview.x1 + " " + freeWirePreview.y1
                  + " C " + (freeWirePreview.x1 + pull * direction) + " " + freeWirePreview.y1
                  + " " + (freeWirePreview.x2 - pull * direction) + " " + freeWirePreview.y2
                  + " " + freeWirePreview.x2 + " " + freeWirePreview.y2;
              })()}
            />
          </svg>
        )}
      </WhiteboardNodeActionsContext.Provider>
    </div>
  );
}
