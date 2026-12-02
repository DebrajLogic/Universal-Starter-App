"use client";

// ============================================================================
// WB-TOP-TOOLBAR
// Keeps the board title, history, role filter, and canvas controls in one bar.
// ============================================================================
import Link from "next/link";
import {
  ArrowLeft,
  Hand,
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  Save,
  Undo2,
  Workflow,
} from "lucide-react";

import type {
  WhiteboardMode,
  WhiteboardRoleFilter,
} from "../../node-system/node.types";

export type WhiteboardTool = "select" | "pan" | "connect";

interface TopToolbarProps {
  mode: WhiteboardMode;
  activeTool: WhiteboardTool;
  saveState: "ready" | "saving" | "saved" | "error";
  roleFilter: WhiteboardRoleFilter;
  onToolChange: (tool: WhiteboardTool) => void;
  onRoleFilterChange: (role: WhiteboardRoleFilter) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function TopToolbar({
  mode,
  activeTool,
  saveState,
  roleFilter,
  onToolChange,
  onRoleFilterChange,
  onUndo,
  onRedo,
  onFit,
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

  const tools = [
    { id: "select" as const, label: "Select", icon: MousePointer2 },
    { id: "pan" as const, label: "Pan", icon: Hand },
    { id: "connect" as const, label: "Connect", icon: Workflow },
  ];

  return (
    <div
      data-component-id="WB-TOP-TOOLBAR"
      data-inspector-name="Board title, tools, history, and role filter"
      className="whiteboard-floating-toolbar"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Link
          href="/whiteboard"
          aria-label="Back to whiteboard home"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-100">
            {title}
          </p>
          <p className="text-[9px] text-slate-500">
            {mode === "universal" ? "Freeform board" : "Architecture board"}
          </p>
        </div>
      </div>

      <span className="h-8 w-px bg-white/10" />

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
              className={
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition " +
                (isActive
                  ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-100"
                  : "border-transparent text-slate-400 hover:bg-white/10 hover:text-white")
              }
            >
              <Icon size={14} />
              {tool.label}
            </button>
          );
        })}
      </div>

      <label className="flex items-center gap-2 text-[10px] text-slate-400">
        Role
        <select
          aria-label="Filter wires by role"
          value={roleFilter}
          onChange={(event) => onRoleFilterChange(
            event.target.value as WhiteboardRoleFilter,
          )}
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
          title="Undo (Ctrl+Z)"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <Redo2 size={15} />
        </button>
      </div>

      <span className="h-8 w-px bg-white/10" />

      <div className="flex items-center gap-1">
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
  );
}
