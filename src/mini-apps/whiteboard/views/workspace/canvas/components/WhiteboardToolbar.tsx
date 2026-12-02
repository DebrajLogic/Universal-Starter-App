"use client";

// ============================================================================
// SA-WHITEBOARD-CANVAS-TOOLBAR
// Makes every canvas action visible and easy to understand at a glance.
// ============================================================================
import {
  ArrowLeft, Hand, Maximize2, Minus, MousePointer2, Plus,
  Redo2, Save, Workflow, Undo2,
} from "lucide-react";
import Link from "next/link";
import type { WhiteboardMode } from "../../../../features/node-system/node.types";

export type WhiteboardTool = "select" | "pan" | "connect";

interface WhiteboardToolbarProps {
  mode: WhiteboardMode;
  activeTool: WhiteboardTool;
  saveState: "ready" | "saving" | "saved" | "error";
  onToolChange: (tool: WhiteboardTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function WhiteboardToolbar({
  mode, activeTool, saveState, onToolChange,
  onUndo, onRedo, onFit, onZoomIn, onZoomOut,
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

  const toolHint = {
    select: "Click to inspect · drag a block to move · middle-drag to pan",
    pan: "Drag anywhere on the canvas to move around",
    connect: "Drag a glowing handle to another block",
  }[activeTool];

  return (
    <div
      data-component-id="SA-WHITEBOARD-CANVAS-TOOLBAR"
      data-inspector-name="Canvas tools, zoom, history, and save status"
      className="relative z-20 flex h-16 shrink-0 items-center gap-4 border-b border-white/10 bg-[#111722] px-4"
    >
      <div className="flex min-w-[220px] items-center gap-2">
        <Link href="/whiteboard" aria-label="Back to whiteboard home" className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white">
          <ArrowLeft size={17} />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-100">{title}</p>
          <p className="text-[10px] text-slate-500">
            {mode === "universal" ? "Freeform workspace" : "Root spine architecture"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onToolChange(tool.id)}
              aria-pressed={isActive}
              title={tool.label}
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${isActive ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,.16)]" : "border-transparent text-slate-400 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={15} />
              {tool.label}
            </button>
          );
        })}
      </div>

      <p className="min-w-0 flex-1 truncate text-[11px] text-slate-400" aria-live="polite">
        {toolHint}
      </p>

      <div className="flex shrink-0 items-center gap-1">
        <span className="mr-2 flex items-center gap-1.5 text-[10px] text-slate-500">
          <Save size={12} className={saveState === "error" ? "text-red-400" : "text-emerald-400"} />
          {saveLabel}
        </span>
        <button type="button" onClick={onUndo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Undo last change" title="Undo">
          <Undo2 size={16} />
        </button>
        <button type="button" onClick={onRedo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Redo last change" title="Redo">
          <Redo2 size={16} />
        </button>
        <span className="mx-1 h-6 w-px bg-white/10" />
        <button type="button" onClick={onZoomOut} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Zoom out" title="Zoom out">
          <Minus size={16} />
        </button>
        <button type="button" onClick={onZoomIn} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Zoom in" title="Zoom in">
          <Plus size={16} />
        </button>
        <button type="button" onClick={onFit} className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white" aria-label="Fit board to screen" title="Fit board">
          <Maximize2 size={16} />
        </button>
      </div>
    </div>
  );
}
