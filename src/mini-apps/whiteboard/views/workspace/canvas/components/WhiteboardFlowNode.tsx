"use client";

// ============================================================================
// SA-WHITEBOARD-FLOW-NODES
// Gives each block a clear visual role and connection points people can grab.
// The same card system serves freeform notes and Next.js architecture blocks.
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
  root: "border-cyan-400/60 bg-cyan-950/80",
  section: "border-indigo-400/50 bg-indigo-950/75",
  note: "border-amber-300/50 bg-amber-950/70",
  folder: "border-sky-400/40 bg-sky-950/70",
  page: "border-violet-400/40 bg-violet-950/70",
  component: "border-fuchsia-400/40 bg-fuchsia-950/70",
  api: "border-emerald-400/40 bg-emerald-950/70",
  database: "border-orange-400/40 bg-orange-950/70",
  route: "border-sky-400/40 bg-sky-950/70",
  view: "border-violet-400/40 bg-violet-950/70",
  feature: "border-fuchsia-400/40 bg-fuchsia-950/70",
  engine: "border-emerald-400/40 bg-emerald-950/70",
  shared: "border-amber-300/40 bg-amber-950/70",
};

export function WhiteboardFlowNode({ data, selected }: NodeProps) {
  const nodeData = data as WhiteboardNodeData;
  const Icon = NODE_ICONS[nodeData.kind];
  const isRoot = nodeData.kind === "root";
  const isSection = nodeData.kind === "section";
  const targetPosition = nodeData.side === "left" ? Position.Right : Position.Left;
  const sourcePosition = nodeData.side === "left" ? Position.Left : Position.Right;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      data-component-id={`SA-WHITEBOARD-NODE-${nodeData.kind.toUpperCase()}`}
      data-inspector-name={`Whiteboard ${nodeData.kind} block`}
      className={`relative min-w-[190px] rounded-xl border px-3 py-3 shadow-xl transition ${NODE_TONES[nodeData.kind]} ${selected ? "ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#0b0e14]" : ""} ${isRoot ? "min-w-[270px] px-4 py-4" : ""}`}
    >
      {!isRoot && (
        <Handle
          type="target"
          position={isSection || nodeData.side ? targetPosition : Position.Top}
          id="in"
          className="!h-2.5 !w-2.5 !border-2 !border-slate-200 !bg-cyan-400"
        />
      )}
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/20 text-cyan-100">
          <Icon size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-100">{nodeData.title}</p>
          {nodeData.subtitle && (
            <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-300/80">{nodeData.subtitle}</p>
          )}
        </div>
      </div>
      {nodeData.description && (
        <p className="mt-2 border-t border-white/10 pt-2 text-[10px] leading-4 text-slate-300">{nodeData.description}</p>
      )}
      <Handle
        type="source"
        position={isRoot ? Position.Bottom : isSection ? sourcePosition : Position.Bottom}
        id="out"
        className="!h-2.5 !w-2.5 !border-2 !border-slate-200 !bg-cyan-400"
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
