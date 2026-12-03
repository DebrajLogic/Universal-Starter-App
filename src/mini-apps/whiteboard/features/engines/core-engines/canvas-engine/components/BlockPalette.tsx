"use client";

// ============================================================================
// SA-WB-BLOCK-PALETTE
// Makes adding blocks a one-click action, with drag-and-drop as an extra option.
// This keeps the board usable on touch screens and for first-time users.
// ============================================================================

import { useEffect, useState } from "react";
import {
  Component,
  Database,
  FileCode2,
  Folder,
  GripVertical,
  Layers3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type { WhiteboardNodeKind } from "../../../../node-system/node.types";
import { DraggablePanel } from "./DraggablePanel";

interface BlockPaletteProps {
  selectedCount: number;
  onAddKind: (kind: WhiteboardNodeKind) => void;
  onCreateContainer: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

const BLOCKS = [
  { kind: "folder", label: "Folder", detail: "Group related files", icon: Folder },
  { kind: "page", label: "Page", detail: "page.tsx", icon: FileCode2 },
  { kind: "component", label: "Component", detail: "Reusable interface", icon: Component },
  { kind: "database", label: "Server / DB", detail: "Data and server work", icon: Database },
] as const;

export function BlockPalette({
  selectedCount,
  onAddKind,
  onCreateContainer,
  isOpen,
  onToggle,
}: BlockPaletteProps) {
  const [canDragBlocks, setCanDragBlocks] = useState(false);

  // Touch users tap to add; desktop users can also drag blocks onto the canvas.
  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updateDragSupport = () => setCanDragBlocks(media.matches);

    updateDragSupport();
    media.addEventListener("change", updateDragSupport);

    return () => media.removeEventListener("change", updateDragSupport);
  }, []);

  return (
    <DraggablePanel panelId="palette" className="whiteboard-panel-position whiteboard-panel-position--palette">
      <aside
        data-component-id={isOpen ? "SA-WB-BLOCK-PALETTE" : "SA-WB-BLOCK-PALETTE-COLLAPSED"}
        data-inspector-name="Collapsible one-click block creator and group action"
        aria-label="Block palette"
        className={"whiteboard-block-palette" + (isOpen ? "" : " whiteboard-block-palette--closed")}
      >
        <div className={"flex items-center border-b border-white/10 " + (isOpen ? "justify-between px-3 py-3" : "justify-center px-1 py-2")}>
          <div
            data-panel-drag-handle
            title="Drag to move block palette"
            className={"cursor-grab touch-none active:cursor-grabbing " + (isOpen ? "min-w-0 flex-1" : "w-full")}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">
              <span className="flex items-center justify-center gap-2">
                <GripVertical size={14} className="shrink-0 text-slate-500" />
                {isOpen && "Add to board"}
              </span>
            </p>
            {isOpen && (
              <p className="mt-1 pl-6 text-[9px] text-slate-500">
                Click to add · drag to place
              </p>
            )}
          </div>
          {isOpen && (
            <button
              type="button"
              onClick={onToggle}
              data-panel-drag-ignore
              aria-label="Collapse block palette"
              title="Collapse palette"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronDown size={15} />
            </button>
          )}
        </div>

        {isOpen ? (
          <div className="space-y-2 p-2">
            {BLOCKS.map((block) => {
              const Icon = block.icon;

              return (
                <button
                  key={block.kind}
                  type="button"
                  draggable={canDragBlocks}
                  onClick={() => onAddKind(block.kind)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData(
                      "application/x-whiteboard-node",
                      block.kind,
                    );
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                  aria-label={"Add " + block.label}
                  className="flex w-full cursor-grab items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.025] px-2.5 py-2 text-left transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.06] active:cursor-grabbing"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-300">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-slate-100">
                      {block.label}
                    </span>
                    <span className="mt-0.5 block text-[9px] text-slate-500">
                      {block.detail}
                    </span>
                  </span>
                </button>
              );
            })}

            <div className="border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={onCreateContainer}
                disabled={selectedCount < 2}
                title={selectedCount < 2
                  ? "Select two or more blocks first"
                  : "Put selected blocks inside one container"}
                className="flex w-full items-center gap-2.5 rounded-lg border border-dashed border-cyan-400/40 bg-cyan-400/[0.06] px-2.5 py-2 text-left transition hover:border-cyan-300/70 hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-950 text-cyan-200">
                  <Layers3 size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold text-slate-100">
                    Container
                  </span>
                  <span className="mt-0.5 block text-[9px] text-slate-500">
                    {selectedCount < 2
                      ? "Select 2+ blocks first"
                      : "Group " + selectedCount + " selected blocks"}
                  </span>
                </span>
              </button>
              <p className="px-1 pt-2 text-[9px] leading-4 text-slate-600">
                Drag empty space to select. Hold Shift to add blocks.
              </p>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            data-panel-drag-ignore
            aria-label="Open block palette"
            title="Open block palette"
            className="flex w-full flex-col items-center gap-2 pb-4 pt-3 text-slate-300 transition hover:text-white"
          >
            <Layers3 size={17} />
            <span className="text-[9px] [writing-mode:vertical-rl]">Blocks</span>
            <ChevronRight size={14} />
          </button>
        )}
      </aside>
    </DraggablePanel>
  );
}
