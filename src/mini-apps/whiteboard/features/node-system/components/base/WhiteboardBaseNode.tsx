"use client";

// ============================================================================
// SA-WB-BASE-NODE
// Gives every block the same frame, title editing, border ports, and drag surface.
// Specialized nodes add only the rules or content that make them different.
// ============================================================================
import { motion } from "motion/react";
import { Handle, Position, useStore } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useContext, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from "react";


import type { WhiteboardNodeData, WhiteboardNodeKind } from "../../node.types";
import type { WhiteboardNodeAppearance } from "./node-appearance";
import {
  getNearestEdgeAnchor,
  WHITEBOARD_EDGE_HIT_SIZE,
} from "../../../engines/interaction-engine/hit-test/hit-test.engine";
import { WhiteboardNodeActionsContext } from "../node-context";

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

const MIN_CANVAS_ZOOM = 0.16;
const MAX_READABLE_SCALE = 1 / MIN_CANVAS_ZOOM;
const getNearestEdge = getNearestEdgeAnchor;

function updateNodeHoverZone(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.dataset.hoverZone = getNearestEdge(
    event.currentTarget.getBoundingClientRect(),
    event.clientX,
    event.clientY,
    1,
    WHITEBOARD_EDGE_HIT_SIZE,
  ) ? "edge" : "inside";
}

/** SA-WB-FLOW-NODE — lets people rename, move, connect, and group each block. */

export interface WhiteboardBaseNodeProps extends NodeProps {
  /** Selects the component-specific look while keeping shared node behaviour in one place. */
  componentKind: WhiteboardNodeKind;
  /** Each type supplies its own icon, tone, and layout from its component folder. */
  appearance: WhiteboardNodeAppearance;
  /** Ring opts out of wire-start behaviour; other node types keep the shared default. */
  canStartWire?: boolean;
  children?: ReactNode;
}

export function WhiteboardBaseNode({
  id,
  data,
  selected,
  componentKind,
  appearance,
  canStartWire = componentKind !== "ring",
  children,
}: WhiteboardBaseNodeProps) {
  const nodeData = data as WhiteboardNodeData;
  const actions = useContext(WhiteboardNodeActionsContext);
  // SA-WB-ZOOM-READABLE-TYPE — keeps labels at a steady screen size as the board zooms.
  const zoom = useStore((state) => state.transform[2]);
  const readableScale = Math.min(
    MAX_READABLE_SCALE,
    Math.max(0.5, 1 / Math.max(zoom, MIN_CANVAS_ZOOM)),
  );
  const readableStyle = {
    "--wb-readable-scale": readableScale,
  } as CSSProperties;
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

  const Icon = appearance.icon;
  const isRoot = appearance.layout === "root";
  const isContainer = appearance.layout === "container";
  const isRing = appearance.layout === "ring";
  const isNextJsModule = actions?.mode === "nextjs"
    && !isRoot && !isContainer && !isRing;
  const isNextJsFolder = isNextJsModule && appearance.layout === "folder";
  if (isContainer) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        data-component-id="SA-WB-NODE-CONTAINER"
        data-inspector-name="Container node built on shared whiteboard behaviour"
        style={readableStyle}
        onPointerDown={(event) => actions?.onStartFreeWire(id, event)}
        onPointerMove={updateNodeHoverZone}
        onPointerLeave={(event) => { delete event.currentTarget.dataset.hoverZone; }}
        className={
          "whiteboard-node-card whiteboard-node-drag-area relative h-full w-full rounded-2xl border border-dashed shadow-xl backdrop-blur-sm " +
          appearance.tone +
          (selected ? " ring-2 ring-cyan-300/80" : "")
        }
      >
        <div className="whiteboard-node-drag-area flex items-center gap-2 border-b border-cyan-300/15 px-2.5 py-1.5">
          <Icon size={16} className="shrink-0 text-cyan-200" />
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
              className="nodrag w-full rounded border border-cyan-300/70 bg-slate-950 px-1.5 py-1 text-sm text-white outline-none"
            />
          ) : (
            <p
              title="Double-click to rename container"
              onDoubleClick={(event) => {
                event.stopPropagation();
                actions?.onStartRename(id);
              }}
              className="whiteboard-node-title cursor-text truncate font-semibold text-cyan-50"
            >
              {nodeData.title}
            </p>
          )}
          <span className="whiteboard-node-subtitle ml-auto whitespace-nowrap text-cyan-100/50">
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
      data-node-layout={appearance.layout}
      data-nextjs-module={isNextJsModule ? "true" : undefined}
      data-inspector-name={"Whiteboard " + componentKind + " component"}
      style={readableStyle}
      onPointerDown={canStartWire ? (event) => actions?.onStartFreeWire(id, event) : undefined}
      onPointerMove={updateNodeHoverZone}
      onPointerLeave={(event) => { delete event.currentTarget.dataset.hoverZone; }}
      className={
        "whiteboard-node-card whiteboard-node-drag-area relative border shadow-lg transition-all " +
        (isRoot
          ? "flex h-[132px] w-[132px] flex-col items-center justify-center rounded-full px-2 text-center "
          : isRing
            ? "flex h-[20px] w-[44px] items-center justify-center rounded-full border-2 border-dashed px-0 text-center "
            : isNextJsFolder
            ? "flex h-[34px] w-[210px] items-center rounded-full px-3 py-1 "
            : isNextJsModule
              ? "flex h-[44px] w-[210px] items-center rounded-full px-3 py-1.5 "
              : "min-w-[150px] max-w-[170px] rounded-lg px-2 py-1.5 ") +
        appearance.tone +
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
          <Icon size={isRoot ? 17 : isRing ? 12 : 16} />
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
              className="nodrag w-full rounded border border-cyan-300/70 bg-slate-950 px-1.5 py-1 text-sm text-white outline-none"
            />
          ) : (
            <p
              title="Double-click to rename"
              onDoubleClick={(event) => {
                event.stopPropagation();
                actions?.onStartRename(id);
              }}
              className={
                "whiteboard-node-title cursor-text truncate " +
                (isNextJsModule
                  ? "text-[15px] font-semibold leading-5 text-current"
                  : "text-base font-semibold leading-5 text-slate-50")
              }
            >
              {nodeData.title}
            </p>
          )}
          {!isNextJsModule && !isRing && nodeData.subtitle && (
            <p className="whiteboard-node-subtitle mt-0.5 truncate leading-4 text-slate-200/90">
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

