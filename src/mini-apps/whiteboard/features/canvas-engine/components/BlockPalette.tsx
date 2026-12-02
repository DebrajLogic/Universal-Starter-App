"use client";

// ============================================================================
// WB-BLOCK-PALETTE
// Gives people four clear building blocks to drag onto the canvas.
// Clicking a block also lets people place it with the next canvas click.
// ============================================================================
import {
  Component,
  Database,
  FileCode2,
  Folder,
} from "lucide-react";

import type { WhiteboardNodeKind } from "../../node-system/node.types";

interface BlockPaletteProps {
  selectedKind: WhiteboardNodeKind | null;
  onSelectKind: (kind: WhiteboardNodeKind) => void;
}

const BLOCKS = [
  {
    kind: "folder",
    label: "Folder Group",
    detail: "Group related files",
    icon: Folder,
  },
  {
    kind: "page",
    label: "Page",
    detail: "page.tsx",
    icon: FileCode2,
  },
  {
    kind: "component",
    label: "UI Component",
    detail: "Reusable interface",
    icon: Component,
  },
  {
    kind: "database",
    label: "Server / DB",
    detail: "Data and server work",
    icon: Database,
  },
] as const;

export function BlockPalette({
  selectedKind,
  onSelectKind,
}: BlockPaletteProps) {
  return (
    <aside
      data-component-id="WB-BLOCK-PALETTE"
      data-inspector-name="Left dock with four draggable block types"
      aria-label="Block palette"
      className="whiteboard-block-palette"
    >
      <div className="border-b border-white/10 px-3 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">
          Blocks
        </p>
        <p className="mt-1 text-[9px] text-slate-500">
          Drag onto the board
        </p>
      </div>

      <div className="space-y-2 p-2">
        {BLOCKS.map((block) => {
          const Icon = block.icon;
          const isSelected = selectedKind === block.kind;

          return (
            <button
              key={block.kind}
              type="button"
              draggable
              onClick={() => onSelectKind(block.kind)}
              onDragStart={(event) => {
                event.dataTransfer.setData(
                  "application/x-whiteboard-node",
                  block.kind,
                );
                event.dataTransfer.effectAllowed = "copy";
                onSelectKind(block.kind);
              }}
              className={
                "flex w-full cursor-grab items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition active:cursor-grabbing " +
                (isSelected
                  ? "border-cyan-400/70 bg-cyan-400/10"
                  : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.06]")
              }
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
      </div>
    </aside>
  );
}
