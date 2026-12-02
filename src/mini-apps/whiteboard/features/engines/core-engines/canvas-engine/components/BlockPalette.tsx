"use client";

// ============================================================================
// WB-BLOCK-PALETTE
// Keeps useful blocks within reach and groups selected blocks in one click.
// The canvas stays the main workspace; this dock is only a quick shortcut.
// ============================================================================
import {
  Component,
  Database,
  FileCode2,
  Folder,
  Layers3,
} from "lucide-react";

import type { WhiteboardNodeKind } from "../../../../node-system/node.types";

interface BlockPaletteProps {
  selectedKind: WhiteboardNodeKind | null;
  selectedCount: number;
  onSelectKind: (kind: WhiteboardNodeKind) => void;
  onCreateContainer: () => void;
}

const BLOCKS = [
  { kind: "folder", label: "Folder Group", detail: "Group related files", icon: Folder },
  { kind: "page", label: "Page", detail: "page.tsx", icon: FileCode2 },
  { kind: "component", label: "UI Component", detail: "Reusable interface", icon: Component },
  { kind: "database", label: "Server / DB", detail: "Data and server work", icon: Database },
] as const;

export function BlockPalette({
  selectedKind,
  selectedCount,
  onSelectKind,
  onCreateContainer,
}: BlockPaletteProps) {
  return (
    <aside
      data-component-id="WB-BLOCK-PALETTE"
      data-inspector-name="Right dock with draggable blocks and a grouping tool"
      aria-label="Block palette"
      className="whiteboard-block-palette"
    >
      <div className="border-b border-white/10 px-3 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">
          Toolbox
        </p>
        <p className="mt-1 text-[9px] text-slate-500">
          Drag blocks onto the board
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
                event.dataTransfer.setData("application/x-whiteboard-node", block.kind);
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
                <span className="block text-[11px] font-semibold text-slate-100">{block.label}</span>
                <span className="mt-0.5 block text-[9px] text-slate-500">{block.detail}</span>
              </span>
            </button>
          );
        })}

        <div className="border-t border-white/10 pt-2">
          <button
            type="button"
            onClick={onCreateContainer}
            disabled={selectedCount < 2}
            title={selectedCount < 2 ? "Select two or more blocks first" : "Put selected blocks inside one container"}
            className="flex w-full items-center gap-2.5 rounded-lg border border-dashed border-cyan-400/40 bg-cyan-400/[0.06] px-2.5 py-2 text-left transition hover:border-cyan-300/70 hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-950 text-cyan-200">
              <Layers3 size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-slate-100">Container</span>
              <span className="mt-0.5 block text-[9px] text-slate-500">
                {selectedCount < 2 ? "Select 2+ blocks first" : "Group " + selectedCount + " selected blocks"}
              </span>
            </span>
          </button>
          <p className="px-1 pt-2 text-[9px] leading-4 text-slate-600">
            Drag across the canvas or hold Shift and click blocks.
          </p>
        </div>
      </div>
    </aside>
  );
}
