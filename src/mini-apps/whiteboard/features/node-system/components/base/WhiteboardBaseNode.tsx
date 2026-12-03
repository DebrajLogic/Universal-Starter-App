"use client";

// ============================================================================
// SA-WB-BASE-NODE
// Gives every block the same frame, title editing, border ports, and drag surface.
// Specialized nodes add only the rules or content that make them different.
// ============================================================================
import { motion } from "motion/react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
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

import type { WhiteboardNodeData, WhiteboardNodeKind } from "../../node.types";
import { WhiteboardNodeActionsContext } from "../node-context";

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

export interface WhiteboardBaseNodeProps extends NodeProps {
  /** Selects the component-specific look while keeping shared node behaviour in one place. */
  componentKind: WhiteboardNodeKind;
  /** Ring opts out of wire-start behaviour; other node types keep the shared default. */
  canStartWire?: boolean;
  children?: ReactNode;
}

export function WhiteboardBaseNode({
  id,
  data,
  selected,
  componentKind,
  canStartWire = componentKind !== "ring",
  children,
}: WhiteboardBaseNodeProps) {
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

  const Icon = NODE_ICONS[componentKind] ?? File;
  const isRoot = componentKind === "root";
  const isContainer = componentKind === "container";
  const isRing = componentKind === "ring";
  const isNextJsModule = actions?.mode === "nextjs"
    && !isRoot && !isContainer && !isRing;
  const isNextJsFolder = isNextJsModule && componentKind === "folder";
  const nextJsTone = isNextJsFolder
    ? getNextJsFolderTone(nodeData)
    : "border-slate-300/80 bg-slate-700/90 text-slate-50";

  if (isContainer) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        data-component-id="SA-WB-NODE-CONTAINER"
        data-inspector-name="Container node built on shared whiteboard behaviour"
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
        {children}
        <NodeFreeEdgeAnchors targetOnly={!canStartWire} />
      </motion.div>
    );
  }

  return (
    <motion.div
      title={isRing ? "Spacer: drag vertically to move the connected group" : undefined}
      initial={{ opacity: 0, scale: 0.96, y: 5 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      data-component-id={"SA-WB-NODE-" + componentKind.toUpperCase()}
      data-inspector-name={"Whiteboard " + componentKind + " component"}
      onPointerDown={canStartWire ? (event) => actions?.onStartFreeWire(id, event) : undefined}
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
        (isNextJsModule ? nextJsTone : NODE_TONES[componentKind]) +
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
      {children}
            <NodeFreeEdgeAnchors targetOnly={!canStartWire} />
    </motion.div>
  );
}

