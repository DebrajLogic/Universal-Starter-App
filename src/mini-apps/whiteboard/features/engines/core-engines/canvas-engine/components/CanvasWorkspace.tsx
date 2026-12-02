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
  Panel,
  Position,
  ReactFlow,
} from "@xyflow/react";
import type {
  Connection,
  Edge,
  EdgeChange,
  NodeChange,
  NodeProps,
  NodeTypes,
} from "@xyflow/react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, DragEvent, MouseEvent } from "react";
import {
  Braces,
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

import type {
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeData,
  WhiteboardNodeKind,
  WhiteboardSpineData,
} from "../../../../node-system/node.types";
import type { WhiteboardTool } from "./TopToolbar";

interface CanvasWorkspaceProps {
  mode: WhiteboardMode;
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  selectedKind: WhiteboardNodeKind | null;
  activeTool: WhiteboardTool;
  editingNodeId: string | null;
  onStartRename: (id: string) => void;
  onCommitRename: (id: string, title: string) => void;
  onCancelRename: () => void;
  onNodesChange: (changes: NodeChange<WhiteboardFlowNode>[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  onPaneClick: (event: MouseEvent) => void;
  onDragOver: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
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
};

const NODE_TONES: Record<WhiteboardNodeData["kind"], string> = {
  root: "border-cyan-300/70 bg-cyan-950/95",
  section: "border-indigo-400/60 bg-indigo-950/85",
  note: "border-amber-300/50 bg-amber-950/80",
  folder: "border-sky-400/50 bg-sky-950/80",
  page: "border-violet-400/50 bg-violet-950/80",
  component: "border-fuchsia-400/50 bg-fuchsia-950/80",
  api: "border-emerald-400/50 bg-emerald-950/80",
  database: "border-orange-400/50 bg-orange-950/80",
  route: "border-sky-400/50 bg-sky-950/80",
  view: "border-violet-400/50 bg-violet-950/80",
  feature: "border-fuchsia-400/50 bg-fuchsia-950/80",
  engine: "border-emerald-400/50 bg-emerald-950/80",
  shared: "border-amber-300/50 bg-amber-950/80",
  container: "border-cyan-400/45 bg-cyan-950/25",
};

interface WhiteboardNodeActions {
  editingNodeId: string | null;
  onStartRename: (id: string) => void;
  onCommitRename: (id: string, title: string) => void;
  onCancelRename: () => void;
}

const WhiteboardNodeActionsContext = createContext<WhiteboardNodeActions | null>(null);

/** SA-WB-NODE-BORDER-CONNECTORS — gives every block easy grab points on all four edges. */
function NodeBorderConnectors() {
  const sides: Array<{
    name: string;
    position: Position;
    sourceStyle: CSSProperties;
    targetStyle: CSSProperties;
  }> = [
    { name: "left", position: Position.Left, sourceStyle: { top: "42%" }, targetStyle: { top: "58%" } },
    { name: "right", position: Position.Right, sourceStyle: { top: "42%" }, targetStyle: { top: "58%" } },
    { name: "top", position: Position.Top, sourceStyle: { left: "42%" }, targetStyle: { left: "58%" } },
    { name: "bottom", position: Position.Bottom, sourceStyle: { left: "42%" }, targetStyle: { left: "58%" } },
  ];

  return (
    <div
      data-component-id="SA-WB-NODE-CONNECTION-HANDLES"
      data-inspector-name="Hidden-until-hover connection points on each block edge"
      className="contents"
    >
      {sides.map((side) => (
        <span key={side.name}>
          <Handle
            type="source"
            position={side.position}
            id={"source-" + side.name}
            style={side.sourceStyle}
            className="!h-2.5 !w-2.5 !border-2 !border-slate-100 !bg-cyan-300"
          />
          <Handle
            type="target"
            position={side.position}
            id={"target-" + side.name}
            style={side.targetStyle}
            className="!h-2.5 !w-2.5 !border-2 !border-slate-100 !bg-cyan-300"
          />
        </span>
      ))}
    </div>
  );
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

  if (isContainer) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        data-component-id="SA-WB-GROUP-CONTAINER"
        data-inspector-name="Movable container holding selected blocks"
        className={
          "relative h-full w-full rounded-2xl border border-dashed shadow-xl backdrop-blur-sm " +
          NODE_TONES.container +
          (selected ? " ring-2 ring-cyan-300/80" : "")
        }
      >
        <div className="flex items-center gap-2 border-b border-cyan-300/15 px-3 py-2">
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
        <NodeBorderConnectors />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 5 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      data-component-id={"SA-WB-NODE-" + nodeData.kind.toUpperCase()}
      data-inspector-name={"Whiteboard " + nodeData.kind + " block"}
      className={
        "relative border shadow-lg transition-all " +
        (isRoot
          ? "flex h-[132px] w-[132px] flex-col items-center justify-center rounded-full px-3 text-center "
          : "min-w-[150px] max-w-[170px] rounded-lg px-2.5 py-2 ") +
        NODE_TONES[nodeData.kind] +
        (selected
          ? " z-10 ring-[3px] ring-cyan-300 ring-offset-2 ring-offset-[#0b0e14] shadow-[0_0_24px_rgba(34,211,238,.32)]"
          : " hover:border-slate-300/70")
      }
    >
      <div className={isRoot ? "flex flex-col items-center gap-1.5" : "flex min-w-0 items-center gap-2"}>
        <span className={
          "flex shrink-0 items-center justify-center bg-black/25 text-cyan-100 " +
          (isRoot ? "h-8 w-8 rounded-full" : "h-7 w-7 rounded-md")
        }>
          <Icon size={isRoot ? 17 : 14} />
        </span>
        <div className={isRoot ? "w-full min-w-0" : "min-w-0 flex-1"}>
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
              className="cursor-text truncate text-xs font-semibold leading-4 text-slate-50"
            >
              {nodeData.title}
            </p>
          )}
          {nodeData.subtitle && (
            <p className="mt-0.5 truncate text-[9px] leading-3 text-slate-300/80">
              {nodeData.subtitle}
            </p>
          )}
        </div>
      </div>
      <NodeBorderConnectors />
    </motion.div>
  );
}

/** SA-WB-ARCHITECTURE-SPINE — keeps the Next.js starter visually anchored without fake wires. */
function WhiteboardSpineNode({ data }: NodeProps) {
  const spineData = data as WhiteboardSpineData;

  return (
    <div
      data-component-id="SA-WB-ARCHITECTURE-SPINE"
      data-inspector-name={spineData.title}
      className="relative h-full w-full"
    >
      <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(56,189,248,.55)]" />
      {spineData.handles.map((handle) => (
        <Handle
          key={handle.id}
          type="source"
          position={handle.side === "left" ? Position.Left : Position.Right}
          id={handle.id}
          style={{
            top: handle.top + "%",
            left: handle.side === "left" ? 0 : undefined,
            right: handle.side === "right" ? 0 : undefined,
          }}
          className="!h-2 !w-2 !border-2 !border-cyan-100 !bg-cyan-400"
        />
      ))}
    </div>
  );
}

const NODE_TYPES: NodeTypes = {
  whiteboard: WhiteboardFlowNode,
  spine: WhiteboardSpineNode,
};

export function CanvasWorkspace({
  mode,
  nodes,
  edges,
  selectedKind,
  activeTool,
  editingNodeId,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onPaneClick,
  onDragOver,
  onDrop,
}: CanvasWorkspaceProps) {
  return (
    <div
      data-component-id="SA-WB-CANVAS-WORKSPACE"
      data-inspector-name="Infinite whiteboard with direct border connections"
      className="whiteboard-flow-shell"
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <WhiteboardNodeActionsContext.Provider
        value={{ editingNodeId, onStartRename, onCommitRename, onCancelRename }}
      >
        <ReactFlow<WhiteboardFlowNode, Edge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={onPaneClick}
          style={{ width: "100%", height: "100%" }}
          minZoom={0.16}
          maxZoom={2}
          zoomOnScroll
          zoomOnPinch
          zoomOnDoubleClick
          nodesDraggable={activeTool === "select"}
          nodesConnectable={activeTool !== "pan"}
          elementsSelectable={activeTool === "select"}
          selectionOnDrag
          multiSelectionKeyCode="Shift"
          selectionKeyCode="Shift"
          connectionMode={ConnectionMode.Loose}
          panOnDrag={activeTool === "pan" ? true : [1]}
          deleteKeyCode={["Backspace", "Delete"]}
          defaultEdgeOptions={{
            type: "smoothstep",
            style: { stroke: "#94a3b8", strokeWidth: 1.8 },
          }}
          connectionLineStyle={{ stroke: "#38bdf8", strokeWidth: 2 }}
          className={"whiteboard-flow whiteboard-flow--" + activeTool}
        >
          <Background color="rgba(148,163,184,.16)" gap={24} size={1} />
          {mode === "universal" && nodes.length === 0 && !selectedKind && (
            <Panel position="top-center" className="pointer-events-none mt-20">
              <div className="rounded-xl border border-dashed border-slate-600/70 bg-slate-950/70 px-5 py-4 text-center shadow-xl backdrop-blur">
                <p className="text-sm font-semibold text-slate-200">Your canvas is clear.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Drag a block from the right toolbox to get started.
                </p>
              </div>
            </Panel>
          )}
          {selectedKind && activeTool === "select" && (
            <Panel position="top-center" className="pointer-events-none mt-20">
              <div className="rounded-full border border-cyan-400/30 bg-slate-950/85 px-3 py-1.5 text-[10px] text-cyan-200 shadow-lg">
                {selectedKind} selected — click the canvas to place it
              </div>
            </Panel>
          )}
          {mode === "nextjs" && (
            <Panel position="top-left" className="pointer-events-none">
              <div className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-[10px] text-slate-500 backdrop-blur">
                NEXT.JS STARTER <span className="mx-1 text-cyan-400">/</span>
                MOVE · RENAME · DELETE
              </div>
            </Panel>
          )}
        </ReactFlow>
      </WhiteboardNodeActionsContext.Provider>
    </div>
  );
}
