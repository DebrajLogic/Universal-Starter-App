"use client";

// ============================================================================
// SA-WHITEBOARD-CANVAS-TOOLBAR
// Gives the canvas a compact tool belt and leaves the workspace for building.
// Select, Pan, and Connect change how pointer actions behave on the canvas.
// ============================================================================
import {
  ArrowLeft, Hand, Maximize2, MousePointer2, Redo2, Save,
  Workflow, Undo2, PanelRight,
} from "lucide-react";
import Link from "next/link";
import type { WhiteboardMode } from "../../../../features/node-system/node.types";

export type WhiteboardTool = "select" | "pan" | "connect";

interface WhiteboardToolbarProps {
  mode: WhiteboardMode;
  activeTool: WhiteboardTool;
  saveState: "ready" | "saving" | "saved" | "error";
  isPanelOpen: boolean;
  onToolChange: (tool: WhiteboardTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onTogglePanel: () => void;
}

export function WhiteboardToolbar({
  mode, activeTool, saveState, isPanelOpen, onToolChange,
  onUndo, onRedo, onFit, onTogglePanel,
}: WhiteboardToolbarProps) {
  const title = mode === "universal" ? "Universal Whiteboard" : "Next.js Whiteboard";
  const saveLabel = {
    ready: "Local save ready",
    saving: "Saving…",
    saved: "Saved locally",
    error: "Save failed",
  }[saveState];

  const tools = [
    { id: "select" as const, label: "Select", icon: MousePointer2 },
    { id: "pan" as const, label: "Pan", icon: Hand },
    { id: "connect" as const, label: "Connect", icon: Workflow },
  ];

  return (
    <div
      data-component-id="SA-WHITEBOARD-CANVAS-TOOLBAR"
      className="relative z-20 flex min-h-14 flex-wrap items-center gap-2 border-b border-white/10 bg-[#111722] px-3 py-2 sm:px-4"
    >
      <div className="flex min-w-0 items-center gap-2 sm:mr-2">
        <Link href="/whiteboard" aria-label="Back to whiteboard home" className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white">
          <ArrowLeft size={17} />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-100 sm:text-sm">{title}</p>
          <p className="hidden text-[10px] text-slate-500 sm:block">
            {mode === "universal" ? "Freeform workspace" : "Root spine architecture"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onToolChange(tool.id)}
              aria-pressed={active}
              title={tool.label}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-medium transition sm:px-3 ${active ? "bg-cyan-400/15 text-cyan-200 shadow-inner" : "text-slate-400 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={15} />
              <span className="hidden sm:inline">{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div className="ml-auto flex items-center gap-1">
        <span className="mr-1 hidden items-center gap-1.5 text-[10px] text-slate-500 xl:inline-flex">
          <Save size={12} className={saveState === "error" ? "text-red-400" : "text-emerald-400"} />
          {saveLabel}
        </span>
        <button type="button" onClick={onUndo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Undo last change" title="Undo">
          <Undo2 size={16} />
        </button>
        <button type="button" onClick={onRedo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Redo last change" title="Redo">
          <Redo2 size={16} />
        </button>
        <button type="button" onClick={onFit} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Fit board to screen" title="Fit board">
          <Maximize2 size={16} />
        </button>
        <button
          type="button"
          onClick={onTogglePanel}
          aria-pressed={isPanelOpen}
          aria-label="Toggle blocks panel"
          title="Blocks and properties"
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <PanelRight size={16} />
        </button>
      </div>
    </div>
  );
}
