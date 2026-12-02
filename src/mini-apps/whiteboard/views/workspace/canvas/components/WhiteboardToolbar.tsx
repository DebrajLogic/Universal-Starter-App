"use client";

// ============================================================================
// SA-WHITEBOARD-CANVAS-TOOLBAR
// Keeps the most-used canvas actions close without crowding the workspace.
// Mobile buttons open the block library and inspector as slide-out panels.
// ============================================================================
import {
  ArrowLeft, Grid2X2, Redo2, Save, Undo2, PanelLeft, PanelRight, Maximize2,
} from "lucide-react";
import Link from "next/link";
import type { WhiteboardMode } from "../../../../features/node-system/node.types";

interface WhiteboardToolbarProps {
  mode: WhiteboardMode;
  saveState: "ready" | "saving" | "saved" | "error";
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onToggleLibrary: () => void;
  onToggleInspector: () => void;
}

export function WhiteboardToolbar({
  mode, saveState, onUndo, onRedo, onFit, onToggleLibrary, onToggleInspector,
}: WhiteboardToolbarProps) {
  const title = mode === "universal" ? "Universal Whiteboard" : "Next.js Whiteboard";
  const saveLabel = {
    ready: "Local save ready",
    saving: "Saving…",
    saved: "Saved locally",
    error: "Save failed",
  }[saveState];

  return (
    <div
      data-component-id="SA-WHITEBOARD-CANVAS-TOOLBAR"
      className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-color_3 bg-[#111722] px-3 py-2 sm:px-4"
    >
      <div className="flex min-w-0 items-center gap-2">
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
      <div className="flex items-center gap-1">
        <span className="mr-1 hidden items-center gap-1.5 text-[10px] text-slate-500 md:inline-flex">
          <Save size={12} className={saveState === "error" ? "text-red-400" : "text-emerald-400"} />
          {saveLabel}
        </span>
        <button type="button" onClick={onToggleLibrary} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Open block library">
          <PanelLeft size={16} />
        </button>
        <button type="button" onClick={onUndo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Undo last change" title="Undo">
          <Undo2 size={16} />
        </button>
        <button type="button" onClick={onRedo} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Redo last change" title="Redo">
          <Redo2 size={16} />
        </button>
        <button type="button" onClick={onFit} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Fit board to screen" title="Fit board">
          <Maximize2 size={16} />
        </button>
        <button type="button" onClick={onToggleInspector} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Open block inspector">
          <PanelRight size={16} />
        </button>
        <Link href="/whiteboard" className="hidden items-center gap-1 rounded-lg border border-white/10 px-2.5 py-2 text-[10px] font-medium text-slate-400 hover:bg-white/10 sm:inline-flex">
          <Grid2X2 size={13} />
          All boards
        </Link>
      </div>
    </div>
  );
}
