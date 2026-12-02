"use client";

// ============================================================================
// SA-WHITEBOARD-BLOCK-LIBRARY
// Gives people a quick way to add the right building block to the open canvas.
// The list changes by canvas type so Universal and Next.js stay focused.
// ============================================================================
import {
  Braces, Code2, Component, Database, File, Folder, Layers3,
  Plus, StickyNote, Workflow, X,
} from "lucide-react";
import type { WhiteboardMode, WhiteboardNodeKind } from "../../../../features/node-system/node.types";

interface BlockLibraryPanelProps {
  mode: WhiteboardMode;
  isOpen: boolean;
  onAdd: (kind: WhiteboardNodeKind) => void;
  onClose: () => void;
}

const UNIVERSAL_BLOCKS = [
  { kind: "note", label: "Note", icon: StickyNote },
  { kind: "folder", label: "Folder", icon: Folder },
  { kind: "page", label: "Page", icon: File },
  { kind: "component", label: "Component", icon: Component },
  { kind: "api", label: "API", icon: Workflow },
  { kind: "database", label: "Database", icon: Database },
] as const;

const NEXTJS_BLOCKS = [
  { kind: "route", label: "Route", icon: Workflow },
  { kind: "view", label: "View", icon: File },
  { kind: "feature", label: "Feature", icon: Code2 },
  { kind: "engine", label: "Engine", icon: Braces },
  { kind: "shared", label: "Shared module", icon: Layers3 },
  { kind: "page", label: "Page", icon: File },
  { kind: "component", label: "Component", icon: Component },
  { kind: "folder", label: "Folder", icon: Folder },
  { kind: "api", label: "API route", icon: Workflow },
  { kind: "database", label: "Database", icon: Database },
] as const;

export function BlockLibraryPanel({ mode, isOpen, onAdd, onClose }: BlockLibraryPanelProps) {
  const blocks = mode === "universal" ? UNIVERSAL_BLOCKS : NEXTJS_BLOCKS;

  return (
    <aside
      data-component-id="SA-WHITEBOARD-BLOCK-LIBRARY"
      className={`absolute inset-y-0 left-0 z-20 w-[min(82vw,250px)] overflow-y-auto border-r border-color_3 bg-[#111722] p-3 shadow-2xl transition-transform lg:relative lg:z-0 lg:w-56 lg:shrink-0 lg:translate-x-0 lg:shadow-none ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      aria-label="Block library"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-200">Block library</p>
          <p className="mt-1 text-[10px] text-slate-500">
            {mode === "universal" ? "Freeform building blocks" : "Next.js building blocks"}
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close block library">
          <X size={16} />
        </button>
      </div>
      <div className="mt-5 space-y-2">
        {blocks.map((block) => {
          const Icon = block.icon;
          return (
            <button
              key={block.kind}
              type="button"
              onClick={() => onAdd(block.kind as WhiteboardNodeKind)}
              className="flex w-full items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/5 text-cyan-300">
                <Icon size={15} />
              </span>
              <span className="flex-1">{block.label}</span>
              <Plus size={14} className="text-slate-500" />
            </button>
          );
        })}
      </div>
      <p className="mt-6 rounded-lg border border-white/10 bg-black/20 p-3 text-[10px] leading-5 text-slate-500">
        Add a block, then drag it onto the canvas. Connect blocks by pulling from one handle to another.
      </p>
    </aside>
  );
}
