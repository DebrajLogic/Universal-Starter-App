"use client";

// ============================================================================
// WB-TREE-PREVIEW-SIDEBAR
// Shows real wire groups and gently floats only fully isolated components.
// The copied text matches the visible tree, so both tell the same story.
// ============================================================================
import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, Copy, FolderTree, GripVertical } from "lucide-react";
import type { Edge } from "@xyflow/react";

import type {
  WhiteboardFlowNode,
  WhiteboardMode,
} from "../../../../node-system/node.types";
import { buildAsciiTree } from "../ascii-tree";
import { DraggablePanel } from "./DraggablePanel";

interface TreePreviewSidebarProps {
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  mode: WhiteboardMode;
  isOpen: boolean;
  onToggle: () => void;
}

export function TreePreviewSidebar({
  nodes,
  edges,
  mode,
  isOpen,
  onToggle,
}: TreePreviewSidebarProps) {
  const [copyState, setCopyState] = useState("Copy");
  const treePreview = useMemo(
    () => buildAsciiTree(nodes, edges, mode),
    [nodes, edges, mode],
  );
  const blockCount = nodes.filter(
    (node) => node.type === "whiteboard" && node.data.kind !== "ring",
  ).length;
  const userWireCount = edges.filter((edge) =>
    !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment,
  ).length;

  const copyTree = async () => {
    try {
      await navigator.clipboard.writeText(treePreview.text);
      setCopyState("Copied");
    } catch {
      setCopyState("Copy failed");
    }
  };

  if (!isOpen) {
    return (
      <DraggablePanel panelId="tree" className="whiteboard-panel-position whiteboard-panel-position--tree whiteboard-panel-position--stacked">
        <aside
          data-component-id="SA-WB-TREE-PREVIEW-COLLAPSED"
          data-inspector-name="Collapsed tree preview control"
          className="whiteboard-tree-sidebar whiteboard-tree-sidebar--closed"
        >
          <div
            data-panel-drag-handle
            title="Drag to move tree preview"
            aria-label="Drag tree panel"
            className="flex h-7 cursor-grab touch-none items-center justify-center text-slate-500 active:cursor-grabbing"
          >
            <GripVertical size={13} />
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Open tree preview"
            title="Open tree preview"
            className="flex w-full flex-col items-center gap-2 pb-4 text-slate-300 hover:text-white"
          >
            <FolderTree size={17} />
            <span className="text-[9px] [writing-mode:vertical-rl]">Tree Preview</span>
            <ChevronLeft size={14} />
          </button>
        </aside>
      </DraggablePanel>
    );
  }

  return (
    <DraggablePanel panelId="tree" className="whiteboard-panel-position whiteboard-panel-position--tree whiteboard-panel-position--stacked">
      <aside
        data-component-id="SA-WB-TREE-PREVIEW"
        data-inspector-name="Live wire-based tree and copy control"
        aria-label="Live tree preview"
        className="whiteboard-tree-sidebar"
      >
        <div
          data-panel-drag-handle
          title="Drag to move tree preview"
          className="flex cursor-grab touch-none items-center justify-between border-b border-white/10 px-3 py-3 active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <GripVertical size={14} className="shrink-0 text-slate-500" />
            <FolderTree size={15} className="text-cyan-300" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-100">
                Tree Preview
              </p>
              <p className="mt-0.5 text-[9px] text-slate-500">
                Updates with the canvas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            data-panel-drag-ignore
            aria-label="Collapse tree preview"
            title="Collapse"
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <ChevronDown size={15} />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
          <span className="text-[9px] text-slate-500">
            {blockCount} blocks · {userWireCount} custom links
          </span>
          <button
            type="button"
            onClick={() => void copyTree()}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-[9px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Copy size={11} />
            {copyState}
          </button>
        </div>

        <pre className="min-h-0 flex-1 overflow-auto whitespace-pre p-3 font-mono text-[10px] leading-5 text-slate-300">
          {treePreview.lines.map((line, index) => (
            <span
              key={index}
              className={
                line.isFloating
                  ? "block whiteboard-tree-line--floating"
                  : "block"
              }
            >
              {line.text}
            </span>
          ))}
        </pre>
      </aside>
    </DraggablePanel>
  );
}
