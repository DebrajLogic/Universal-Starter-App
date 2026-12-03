"use client";

// ============================================================================
// SA-WB-PALETTE-BLOCKS-TAB
// Puts every addable block in one place, including the group spacer control.
// ============================================================================
import {
  Boxes,
  Component,
  Database,
  FileCode2,
  Folder,
  Layers3,
  Network,
  Route,
  Server,
  Share2,
  StickyNote,
  Workflow,
  Zap,
  Circle,
  Box,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { WhiteboardNodeKind } from "../../../../features/node-system/node.types";

interface PaletteBlock {
  kind: Exclude<WhiteboardNodeKind, "root">;
  label: string;
  detail: string;
  icon: LucideIcon;
}

interface BlocksPaletteTabProps {
  canDragBlocks: boolean;
  selectedCount: number;
  onAddKind: (kind: WhiteboardNodeKind) => void;
  onAddRing: () => void;
  onCreateContainer: () => void;
}

const BLOCKS: PaletteBlock[] = [
  { kind: "section", label: "Section", detail: "Architecture group", icon: Layers3 },
  { kind: "note", label: "Note", detail: "Freeform note", icon: StickyNote },
  { kind: "folder", label: "Folder", detail: "Group related files", icon: Folder },
  { kind: "page", label: "Page", detail: "page.tsx", icon: FileCode2 },
  { kind: "component", label: "Component", detail: "Reusable interface", icon: Component },
  { kind: "api", label: "API", detail: "Endpoint or handler", icon: Network },
  { kind: "database", label: "Server / DB", detail: "Data and server work", icon: Database },
  { kind: "route", label: "Route", detail: "URL or route group", icon: Route },
  { kind: "view", label: "View", detail: "Screen or page layout", icon: Box },
  { kind: "feature", label: "Feature", detail: "User action or workflow", icon: Zap },
  { kind: "engine", label: "Engine", detail: "Core logic", icon: Workflow },
  { kind: "shared", label: "Shared", detail: "Reusable module", icon: Share2 },
  { kind: "container", label: "Container", detail: "Group selected blocks", icon: Boxes },
  { kind: "ring", label: "Group spacer", detail: "Connect blocks to move them together", icon: Circle },
];

/** SA-WB-PALETTE-BLOCKS-TAB-VIEW — adds blocks without changing wire behavior. */
export function BlocksPaletteTab({
  canDragBlocks,
  selectedCount,
  onAddKind,
  onAddRing,
  onCreateContainer,
}: BlocksPaletteTabProps) {
  return (
    <div
      id="whiteboard-palette-blocks"
      role="tabpanel"
      aria-label="Blocks"
      data-component-id="SA-WB-PALETTE-BLOCKS-TAB"
      className="space-y-2"
    >
      {BLOCKS.map((block) => {
        const Icon = block.icon;
        const isRing = block.kind === "ring";

        return (
          <button
            key={block.kind}
            type="button"
            draggable={canDragBlocks && !isRing}
            onClick={() => {
              if (isRing) onAddRing();
              else onAddKind(block.kind);
            }}
            onDragStart={(event) => {
              if (isRing) {
                event.preventDefault();
                return;
              }

              event.dataTransfer.setData(
                "application/x-whiteboard-node",
                block.kind,
              );
              event.dataTransfer.effectAllowed = "copy";
            }}
            aria-label={"Add " + block.label}
            className="flex w-full cursor-grab items-center gap-2 rounded-lg border border-white/10 bg-white/[0.025] px-2 py-2 text-left transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.06] active:cursor-grabbing"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-300">
              <Icon size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-slate-100">
                {block.label}
              </span>
              <span className="mt-0.5 block text-[9px] leading-3 text-slate-500">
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
          className="flex w-full items-center gap-2 rounded-lg border border-dashed border-cyan-400/40 bg-cyan-400/[0.06] px-2 py-2 text-left transition hover:border-cyan-300/70 hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-950 text-cyan-200">
            <Layers3 size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-slate-100">
              Group selected blocks
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500">
              {selectedCount < 2
                ? "Select 2+ blocks first"
                : "Group " + selectedCount + " selected blocks"}
            </span>
          </span>
        </button>
        <p className="px-1 pt-2 text-[9px] leading-4 text-slate-600">
          The application root stays fixed. Drag empty space to select.
        </p>
      </div>
    </div>
  );
}
