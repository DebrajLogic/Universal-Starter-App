"use client";

// ============================================================================
// SA-WB-ENGINE-ACTIVITY-PANEL
// Shows which board engines just did real work, so every gesture is easier
// to follow. The glow fades when the engine has been quiet for a moment.
// ============================================================================

import { motion } from "motion/react";
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  GripVertical,
} from "lucide-react";

import {
  useWhiteboardEngineActivity,
  type WhiteboardEngineId,
} from "../../../engine-activity/engine-activity.store";
import { DraggablePanel } from "./DraggablePanel";

interface EngineActivityPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

const ENGINE_ROWS: {
  id: WhiteboardEngineId;
  name: string;
  description: string;
}[] = [
  {
    id: "pointer",
    name: "Pointer",
    description: "Reads mouse, touch, and drag input",
  },
  {
    id: "interaction",
    name: "Interaction",
    description: "Chooses the active tool and gesture",
  },
  {
    id: "connection",
    name: "Connection",
    description: "Checks and builds links between blocks",
  },
  {
    id: "object",
    name: "Object",
    description: "Creates and updates board blocks",
  },
  {
    id: "rendering",
    name: "Rendering",
    description: "Prepares wires for the canvas",
  },
  {
    id: "viewport",
    name: "Viewport",
    description: "Moves, zooms, and fits the board",
  },
  {
    id: "selection",
    name: "Selection",
    description: "Tracks selected blocks and groups",
  },
  {
    id: "history",
    name: "History",
    description: "Handles undo and redo",
  },
  {
    id: "persistence",
    name: "Persistence",
    description: "Saves board changes to this browser",
  },
];

export function EngineActivityPanel({
  isOpen,
  onToggle,
}: EngineActivityPanelProps) {
  const activity = useWhiteboardEngineActivity();
  const activeCount = ENGINE_ROWS.filter((engine) => activity[engine.id]).length;

  if (!isOpen) {
    return (
      <DraggablePanel
        panelId="engine-activity"
        className="whiteboard-panel-position whiteboard-panel-position--engine-activity whiteboard-panel-position--stacked"
      >
        <aside
          data-component-id="SA-WB-ENGINE-ACTIVITY-COLLAPSED"
          data-inspector-name="Collapsed engine activity panel"
          className="whiteboard-engine-activity-sidebar whiteboard-engine-activity-sidebar--closed"
        >
          <div
            data-panel-drag-handle
            title="Drag to move engine activity"
            aria-label="Drag engine activity panel"
            className="flex h-7 cursor-grab touch-none items-center justify-center text-slate-500 active:cursor-grabbing"
          >
            <GripVertical size={13} />
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Open engine activity"
            title="Open engine activity"
            className="flex w-full flex-col items-center gap-2 pb-4 text-slate-300 hover:text-white"
          >
            <Activity size={17} />
            <span className="text-[9px] [writing-mode:vertical-rl]">Engine Activity</span>
            <ChevronLeft size={14} />
          </button>
        </aside>
      </DraggablePanel>
    );
  }

  return (
    <DraggablePanel
      panelId="engine-activity"
      className="whiteboard-panel-position whiteboard-panel-position--engine-activity whiteboard-panel-position--stacked"
    >
      <aside
        data-component-id="SA-WB-ENGINE-ACTIVITY-PANEL"
        data-inspector-name="Live activity for all nine whiteboard engines"
        aria-label="Whiteboard engine activity"
        className="whiteboard-engine-activity-sidebar"
      >
        <div
          data-panel-drag-handle
          title="Drag to move engine activity"
          className="flex cursor-grab touch-none items-center justify-between border-b border-white/10 px-3 py-3 active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <GripVertical size={14} className="shrink-0 text-slate-500" />
            <Activity size={15} className="text-cyan-300" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-100">
                Engine Activity
              </p>
              <p className="mt-0.5 text-[9px] text-slate-500">
                {activeCount > 0
                  ? activeCount + " engine" + (activeCount === 1 ? "" : "s") + " working"
                  : "Waiting for board activity"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            data-panel-drag-ignore
            aria-label="Collapse engine activity"
            title="Collapse"
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <ChevronDown size={15} />
          </button>
        </div>

        <div className="whiteboard-engine-activity-list">
          {ENGINE_ROWS.map((engine, index) => {
            const isActive = activity[engine.id];

            return (
              <motion.div
                key={engine.id}
                data-component-id={
                  "SA-WB-ENGINE-ACTIVITY-" + engine.id.toUpperCase()
                }
                data-inspector-name={
                  engine.name + " engine activity status"
                }
                className="whiteboard-engine-activity-row"
                initial={false}
                animate={{
                  borderColor: isActive
                    ? "rgba(103, 232, 249, 0.82)"
                    : "rgba(148, 163, 184, 0.12)",
                  backgroundColor: isActive
                    ? "rgba(8, 145, 178, 0.18)"
                    : "rgba(15, 23, 42, 0.24)",
                  boxShadow: isActive
                    ? "0 0 0 1px rgba(34, 211, 238, 0.12), 0 0 18px rgba(34, 211, 238, 0.24)"
                    : "0 0 0 0 rgba(34, 211, 238, 0)",
                }}
                transition={{ duration: 0.42, ease: "easeInOut" }}
              >
                <span className="whiteboard-engine-activity-index">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-100">
                      {engine.name}
                    </span>
                    <span className={
                      "text-[8px] font-bold uppercase tracking-[0.12em] "
                      + (isActive ? "text-cyan-200" : "text-slate-600")
                    }>
                      {isActive ? "Working" : "Ready"}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[9px] text-slate-500">
                    {engine.description}
                  </span>
                </span>
                <motion.span
                  aria-hidden="true"
                  className="whiteboard-engine-activity-dot"
                  animate={{
                    opacity: isActive ? 1 : 0.28,
                    scale: isActive ? 1 : 0.72,
                    boxShadow: isActive
                      ? "0 0 10px rgba(103, 232, 249, 0.95)"
                      : "0 0 0 rgba(103, 232, 249, 0)",
                  }}
                  transition={{ duration: 0.42, ease: "easeInOut" }}
                />
              </motion.div>
            );
          })}
        </div>
      </aside>
    </DraggablePanel>
  );
}
