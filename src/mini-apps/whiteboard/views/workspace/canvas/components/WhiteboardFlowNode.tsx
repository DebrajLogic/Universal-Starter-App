"use client";

// ============================================================================
// SA-WHITEBOARD-FLOW-NODES
// Keeps architecture blocks small so the whole system stays easy to scan.
// Full notes stay in the inspector; the canvas shows only the useful labels.
// ============================================================================
import {
  Braces, Code2, Component, Database, File, Folder, Layers3,
  StickyNote, Workflow,
} from "lucide-react";
import { motion } from "motion/react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type {
  WhiteboardNodeData,
  WhiteboardSpineData,
} from "../../../../features/node-system/node.types";

const NODE_ICONS = {
  root: Braces, section: Layers3, note: StickyNote, folder: Folder,
  page: File, component: Component, api: Workflow, database: Database,
  route: Workflow, view: File, feature: Code2, engine: Workflow, shared: Layers3,
} as const;

const NODE_TONES: Record<WhiteboardNodeData["kind"], string> = {
  root: "border-cyan-400/60 bg-cyan-950/90",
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
};

export function WhiteboardFlowNode({ data, selected }: NodeProps) {
  const nodeData = data as WhiteboardNodeData;
  const Icon = NODE_ICONS[nodeData.kind];
  const isRoot = nodeData.kind === "root";
  const isSection = nodeData.kind === "section";
  const targetPosition = nodeData.side === "left" ? Position.Right : Position.Left;
  const sourcePosition = nodeData.side === "left" ? Position.Left : Position.Right;
  const widthClass = isRoot
    ? "min-w-[220px] max-w-[220px] px-3.5 py-3"
    : isSection
      ? "min-w-[176px] max-w-[176px] px-3 py-2.5"
      : "min-w-[150px] max-w-[150px] px-2.5 py-2";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 5 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      data-component-id={`SA-WHITEBOARD-NODE-${nodeData.kind.toUpperCase()}`}
      data-inspector-name={`Whiteboard ${nodeData.kind} block`}
      className={`relative rounded-lg border shadow-lg transition-all ${widthClass} ${NODE_TONES[nodeData.kind]} ${selected ? "z-10 ring-[3px] ring-cyan-300 ring-offset-2 ring-offset-[#0b0e14] shadow-[0_0_24px_rgba(34,211,238,.32)]" : "hover:border-slate-300/70"}`}
    >
      {!isRoot && (
        <Handle
          type="target"
          position={isSection || nodeData.side ? targetPosition : Position.Top}
          id="in"
          className="!h-2.5 !w-2.5 !border-2 !border-slate-100 !bg-cyan-300"
        />
      )}
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-black/25 text-cyan-100">
          <Icon size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold leading-4 text-slate-50">
            {nodeData.title}
          </p>
          {nodeData.subtitle && (
            <p className="mt-0.5 truncate text-[9px] leading-3 text-slate-300/80">
              {nodeData.subtitle}
            </p>
          )}
        </div>
      </div>
      <Handle
        type="source"
        position={isRoot ? Position.Bottom : isSection ? sourcePosition : Position.Bottom}
        id="out"
        className="!h-2.5 !w-2.5 !border-2 !border-slate-100 !bg-cyan-300"
      />
    </motion.div>
  );
}

export function WhiteboardSpineNode({ data }: NodeProps) {
  const spineData = data as WhiteboardSpineData;
  const parentPosition = spineData.parentSide === "left" ? Position.Left : Position.Right;

  return (
    <div
      data-component-id="SA-WHITEBOARD-ARCHITECTURE-SPINE"
      data-inspector-name={spineData.title}
      className="relative h-full w-full"
    >
      <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(56,189,248,.55)]" />
      {spineData.hasRootTarget && (
        <Handle type="target" position={Position.Top} id="root-in" className="!h-2.5 !w-2.5 !border-2 !border-cyan-100 !bg-cyan-400" />
      )}
      {spineData.parentSide && (
        <Handle
          type="target"
          position={parentPosition}
          id="parent-in"
          style={{ top: "50%" }}
          className="!h-2.5 !w-2.5 !border-2 !border-slate-200 !bg-cyan-400"
        />
      )}
      {spineData.handles.map((handle) => (
        <Handle
          key={handle.id}
          type="source"
          position={handle.side === "left" ? Position.Left : Position.Right}
          id={handle.id}
          style={{
            top: `${handle.top}%`,
            left: handle.side === "left" ? 0 : undefined,
            right: handle.side === "right" ? 0 : undefined,
          }}
          className="!h-2.5 !w-2.5 !border-2 !border-slate-200 !bg-cyan-400"
        />
      ))}
    </div>
  );
}
