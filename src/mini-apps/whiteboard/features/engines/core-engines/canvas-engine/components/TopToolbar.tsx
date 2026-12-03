"use client";

// ============================================================================
// SA-WB-CANVAS-TOOLBAR
// Keeps navigation and recovery actions close without adding mode switches.
// The canvas itself is always ready to select, move, and connect blocks.
// ============================================================================

import Link from "next/link";
import {
  ArrowLeft,
  Focus,
  GripHorizontal,
  GripVertical,
  Maximize2,
  MousePointer2,
  GitBranch,
  Minus,
  Plus,
  Redo2,
  Save,
  Undo2,
} from "lucide-react";

import { DraggablePanel } from "./DraggablePanel";

import type {
  WhiteboardMode,
  WhiteboardRoleFilter,
} from "../../../../node-system/node.types";
import type { WhiteboardActiveTool } from "../../../interaction-engine/gesture-control/gesture.types";

interface TopToolbarProps {
  mode: WhiteboardMode;
  saveState: "ready" | "saving" | "saved" | "error";
  roleFilter: WhiteboardRoleFilter;
  activeTool: WhiteboardActiveTool;
  selectedCount: number;
  onActiveToolChange: (tool: WhiteboardActiveTool) => void;
  onAddSpacer: () => void;
  onRoleFilterChange: (role: WhiteboardRoleFilter) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onFitSelection: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function TopToolbar({
  mode,
  saveState,
  roleFilter,
  activeTool,
  selectedCount,
  onActiveToolChange,
  onAddSpacer,
  onRoleFilterChange,
  onUndo,
  onRedo,
  onFit,
  onFitSelection,
  onZoomIn,
  onZoomOut,
}: TopToolbarProps) {
  const title = mode === "universal"
    ? "Universal Whiteboard"
    : "Next.js Whiteboard";
  const saveLabel = {
    ready: "Local save ready",
    saving: "Saving…",
    saved: "Saved locally",
    error: "Save failed",
  }[saveState];

  return (
    <DraggablePanel
      panelId="toolbar"
      className="whiteboard-panel-position whiteboard-panel-position--toolbar"
    >
    <div
      data-component-id="SA-WB-CANVAS-TOOLBAR"
      data-inspector-name="Whiteboard navigation, spacer, history, and zoom controls"
      className="whiteboard-floating-toolbar"
    >
      <div
        data-panel-drag-handle
        title="Drag to move toolbar"
        className="flex h-8 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-slate-500 hover:bg-white/10 hover:text-cyan-200 active:cursor-grabbing"
      >
        <GripVertical size={15} />
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <Link
          href="/whiteboard"
          aria-label="Back to whiteboard home"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-100">{title}</p>
          <p className="text-[9px] text-slate-500">
            {mode === "universal" ? "Freeform board" : "Architecture board"}
          </p>
        </div>
      </div>

      <span className="h-8 w-px bg-white/10" />

      <div role="group" aria-label="Whiteboard tools" className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
        <button
          type="button"
          onClick={() => onActiveToolChange("select")}
          aria-pressed={activeTool === "select"}
          aria-label="Select tool"
          title="Select, move, and resize blocks"
          className={activeTool === "select"
            ? "inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-300/15 px-2.5 text-[10px] font-semibold text-cyan-100"
            : "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"}
        >
          <MousePointer2 size={14} />
          Select
        </button>
        <button
          type="button"
          onClick={() => onActiveToolChange("connect")}
          aria-pressed={activeTool === "connect"}
          aria-label="Connect tool"
          title="Click a source block, then click its target"
          className={activeTool === "connect"
            ? "inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet-300/15 px-2.5 text-[10px] font-semibold text-violet-100"
            : "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"}
        >
          <GitBranch size={14} />
          Connect
        </button>
      </div>

      <span className="h-8 w-px bg-white/10" />

      <button
        type="button"
        onClick={onAddSpacer}
        title="Add a spacer to park connected components together"
        aria-label="Add group spacer"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-lime-300/30 bg-lime-300/10 px-2.5 text-[10px] font-semibold text-lime-100 transition hover:bg-lime-300/20"
      >
        <GripHorizontal size={14} />
        Add spacer
      </button>

      <label className="flex items-center gap-2 text-[10px] text-slate-400">
        Role
        <select
          aria-label="Filter wires by role"
          value={roleFilter}
          onChange={(event) =>
            onRoleFilterChange(event.target.value as WhiteboardRoleFilter)
          }
          className="h-8 rounded-lg border border-white/10 bg-slate-950 px-2 text-[10px] text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="all">All</option>
          <option value="public">Public</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="server">Server</option>
        </select>
      </label>

      <span className="h-8 w-px bg-white/10" />

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onUndo}
          aria-label="Undo"
          title="Undo (Ctrl/Cmd+Z)"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          aria-label="Redo"
          title="Redo (Ctrl/Cmd+Shift+Z)"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Redo2 size={15} />
        </button>
      </div>

      <span className="h-8 w-px bg-white/10" />

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onFitSelection}
          disabled={selectedCount === 0}
          aria-label="Fit selected blocks"
          title={selectedCount ? "Focus selected blocks" : "Select blocks first"}
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Focus size={15} />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          onClick={onFit}
          aria-label="Fit board to screen"
          title="Fit board"
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      <span
        className="flex items-center gap-1.5 whitespace-nowrap text-[9px] text-slate-500"
        aria-live="polite"
      >
        <Save
          size={12}
          className={saveState === "error" ? "text-red-400" : "text-emerald-400"}
        />
        {saveLabel}
      </span>
    </div>
    </DraggablePanel>
  );
}
