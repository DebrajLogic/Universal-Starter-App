"use client";

// ============================================================================
// SA-WB-BLOCK-PALETTE
// Keeps the two visible palette tabs simple: add blocks or choose a wire type.
// ============================================================================
import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  Layers3,
} from "lucide-react";

import type { WhiteboardNodeKind } from "../../../features/node-system/node.types";
import type { WhiteboardWireType } from "../../../features/wire-system/wire.types";
import { DraggablePanel } from "../../../features/engines/core-engines/canvas-engine/components/DraggablePanel";
import { BlocksPaletteTab } from "./blocks/BlocksPaletteTab";
import { WiresPaletteTab } from "./wires/WiresPaletteTab";

interface BlockPaletteProps {
  selectedCount: number;
  onAddKind: (kind: WhiteboardNodeKind) => void;
  onAddRing: () => void;
  onCreateContainer: () => void;
  selectedWireType: WhiteboardWireType;
  onSelectWireType: (wireType: WhiteboardWireType) => void;
  isOpen: boolean;
  onToggle: () => void;
}

/** SA-WB-BLOCK-PALETTE-VIEW — keeps block creation and wire styles one tap away. */
export function BlockPalette({
  selectedCount,
  onAddKind,
  onAddRing,
  onCreateContainer,
  selectedWireType,
  onSelectWireType,
  isOpen,
  onToggle,
}: BlockPaletteProps) {
  const [canDragBlocks, setCanDragBlocks] = useState(false);
  const [activeTab, setActiveTab] = useState<"blocks" | "wires">("blocks");

  // Touch users tap to add; desktop users can also drag blocks onto the canvas.
  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updateDragSupport = () => setCanDragBlocks(media.matches);

    updateDragSupport();
    media.addEventListener("change", updateDragSupport);

    return () => media.removeEventListener("change", updateDragSupport);
  }, []);

  return (
    <DraggablePanel
      panelId="palette"
      className="whiteboard-panel-position whiteboard-panel-position--palette"
    >
      <aside
        data-component-id={isOpen
          ? "SA-WB-BLOCK-PALETTE"
          : "SA-WB-BLOCK-PALETTE-COLLAPSED"}
        data-inspector-name="Two-tab block and wire palette"
        aria-label="Block and wire palette"
        className={
          "whiteboard-block-palette"
          + (isOpen ? "" : " whiteboard-block-palette--closed")
        }
      >
        <div
          className={
            "flex items-center border-b border-white/10 "
            + (isOpen
              ? "justify-between px-3 py-3"
              : "justify-center px-1 py-2")
          }
        >
          <div
            data-panel-drag-handle
            title="Drag to move block palette"
            className={
              "cursor-grab touch-none active:cursor-grabbing "
              + (isOpen ? "min-w-0 flex-1" : "w-full")
            }
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">
              <span className="flex items-center justify-center gap-2">
                <GripVertical size={14} className="shrink-0 text-slate-500" />
                {isOpen && "Add to board"}
              </span>
            </p>
            {isOpen && (
              <p className="mt-1 pl-6 text-[9px] text-slate-500">
                Blocks and connection styles
              </p>
            )}
          </div>
          {isOpen && (
            <button
              type="button"
              onClick={onToggle}
              data-panel-drag-ignore
              aria-label="Collapse palette"
              title="Collapse palette"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronDown size={15} />
            </button>
          )}
        </div>

        {isOpen ? (
          <>
            <div
              role="tablist"
              aria-label="Palette sections"
              className="grid grid-cols-2 gap-1 border-b border-white/10 p-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "blocks"}
                aria-controls="whiteboard-palette-blocks"
                onClick={() => setActiveTab("blocks")}
                className={
                  "rounded-md px-2 py-2 text-[10px] font-semibold transition "
                  + (activeTab === "blocks"
                    ? "bg-white/10 text-white"
                    : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-200")
                }
              >
                Blocks
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "wires"}
                aria-controls="whiteboard-palette-wires"
                onClick={() => setActiveTab("wires")}
                className={
                  "rounded-md px-2 py-2 text-[10px] font-semibold transition "
                  + (activeTab === "wires"
                    ? "bg-white/10 text-white"
                    : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-200")
                }
              >
                Wires
              </button>
            </div>

            <div className="whiteboard-palette-content p-2">
              {activeTab === "blocks" ? (
                <BlocksPaletteTab
                  canDragBlocks={canDragBlocks}
                  selectedCount={selectedCount}
                  onAddKind={onAddKind}
                  onAddRing={onAddRing}
                  onCreateContainer={onCreateContainer}
                />
              ) : (
                <WiresPaletteTab
                  selectedWireType={selectedWireType}
                  onSelectWireType={onSelectWireType}
                />
              )}
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            data-panel-drag-ignore
            aria-label="Open block and wire palette"
            title="Open palette"
            className="flex w-full flex-col items-center gap-2 pb-4 pt-3 text-slate-300 transition hover:text-white"
          >
            <Layers3 size={17} />
            <span className="text-[9px] [writing-mode:vertical-rl]">Palette</span>
            <ChevronRight size={14} />
          </button>
        )}
      </aside>
    </DraggablePanel>
  );
}
