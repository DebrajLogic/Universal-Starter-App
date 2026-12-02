"use client";

// ============================================================================
// SA-WHITEBOARD-WORKSPACE-RIGHT-PANEL
// Keeps every block in one scrollable drawer and reuses that drawer for details.
// People can click to choose a block or drag it straight onto the canvas.
// ============================================================================
import {
  Braces, Code2, Component, Database, File, Folder, Layers3,
  StickyNote, Workflow,
} from "lucide-react";
import type {
  WhiteboardCardNode,
  WhiteboardFlowNode,
  WhiteboardMode,
  WhiteboardNodeKind,
} from "../../../../features/node-system/node.types";

interface WorkspaceRightPanelProps {
  mode: WhiteboardMode;
  selectedNode: WhiteboardFlowNode | null;
  selectedKind: WhiteboardNodeKind | null;
  onSelectKind: (kind: WhiteboardNodeKind) => void;
  onChangeNode: (id: string, patch: { title?: string; subtitle?: string; description?: string }) => void;
  onDeleteNode: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onShowBlocks: () => void;
}

const UNIVERSAL_BLOCKS = [
  { kind: "note", label: "Note", detail: "Write an idea or reminder", icon: StickyNote },
  { kind: "folder", label: "Folder", detail: "Group related blocks", icon: Folder },
  { kind: "page", label: "Page", detail: "Map a screen or page", icon: File },
  { kind: "component", label: "Component", detail: "Add a reusable UI piece", icon: Component },
  { kind: "api", label: "API", detail: "Map an endpoint", icon: Workflow },
  { kind: "database", label: "Database", detail: "Map stored data", icon: Database },
] as const;

const NEXTJS_BLOCKS = [
  { kind: "route", label: "Route", detail: "An App Router segment", icon: Workflow },
  { kind: "view", label: "View", detail: "A screen people open", icon: File },
  { kind: "feature", label: "Feature", detail: "A user-facing capability", icon: Code2 },
  { kind: "engine", label: "Engine", detail: "A system that powers features", icon: Braces },
  { kind: "shared", label: "Shared module", detail: "Code reused across screens", icon: Layers3 },
  { kind: "folder", label: "Folder", detail: "Group related files", icon: Folder },
  { kind: "page", label: "Page", detail: "A page.tsx entry", icon: File },
  { kind: "component", label: "Component", detail: "A reusable UI piece", icon: Component },
  { kind: "api", label: "API route", detail: "A Route Handler", icon: Workflow },
  { kind: "database", label: "Database", detail: "A data store", icon: Database },
] as const;

export function WorkspaceRightPanel({
  mode, selectedNode, selectedKind, onSelectKind, onChangeNode,
  onDeleteNode, isOpen, onClose, onShowBlocks,
}: WorkspaceRightPanelProps) {
  const blocks = mode === "universal" ? UNIVERSAL_BLOCKS : NEXTJS_BLOCKS;
  const isEditingCard = selectedNode?.type === "whiteboard";
  const card = isEditingCard ? selectedNode as WhiteboardCardNode : null;

  return (
    <>
      <button
        type="button"
        aria-label="Close right panel backdrop"
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/45 transition-opacity lg:hidden ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        data-component-id="SA-WHITEBOARD-WORKSPACE-RIGHT-PANEL"
        data-inspector-name="Whiteboard blocks and properties panel"
        aria-label="Whiteboard blocks and properties"
        className={`absolute inset-y-0 right-0 z-40 flex w-[min(86vw,300px)] flex-col border-l border-white/10 bg-[#111722] shadow-2xl transition-transform duration-200 lg:relative lg:z-0 lg:w-[250px] lg:shrink-0 lg:translate-x-0 lg:shadow-none ${isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-100">
              {card ? "Block details" : selectedNode?.type === "spine" ? "Structure" : "Block library"}
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              {card ? "Edit the selected block" : selectedNode?.type === "spine" ? "Root architecture line" : "Choose or drag a block"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 lg:hidden">
            Close
          </button>
        </div>

        {card ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <button type="button" onClick={onShowBlocks} className="mb-5 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200">
              ← Back to blocks
            </button>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Block name
              <input
                value={card.data.title}
                onChange={(event) => onChangeNode(card.id, { title: event.target.value })}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </label>
            <label className="mt-4 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Short description
              <input
                value={card.data.subtitle}
                onChange={(event) => onChangeNode(card.id, { subtitle: event.target.value })}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </label>
            <label className="mt-4 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Notes
              <textarea
                value={card.data.description}
                onChange={(event) => onChangeNode(card.id, { description: event.target.value })}
                rows={6}
                className="mt-2 w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs leading-5 text-slate-100 outline-none focus:border-cyan-400"
              />
            </label>
            {card.data.kind !== "root" && (
              <button
                type="button"
                onClick={() => onDeleteNode(card.id)}
                className="mt-6 w-full rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
              >
                Delete block
              </button>
            )}
          </div>
        ) : selectedNode?.type === "spine" ? (
          <div className="p-4">
            <p className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs leading-5 text-slate-300">
              This spine holds the architecture branches in place. It cannot be removed by accident.
            </p>
            <button type="button" onClick={onShowBlocks} className="mt-4 text-[11px] font-semibold text-cyan-300">
              ← Back to blocks
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <p className="mb-3 text-[10px] leading-4 text-slate-500">
              Click a block to select it, then click the canvas. Or drag it straight onto the canvas.
            </p>
            <div className="space-y-2">
              {blocks.map((block) => {
                const Icon = block.icon;
                const isSelected = selectedKind === block.kind;
                return (
                  <button
                    key={block.kind}
                    type="button"
                    draggable
                    onClick={() => onSelectKind(block.kind as WhiteboardNodeKind)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("application/x-whiteboard-node", block.kind);
                      event.dataTransfer.effectAllowed = "copy";
                      onSelectKind(block.kind as WhiteboardNodeKind);
                    }}
                    className={`flex w-full cursor-grab items-center gap-3 rounded-xl border px-3 py-3 text-left transition active:cursor-grabbing ${isSelected ? "border-cyan-400/70 bg-cyan-400/10" : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.06]"}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-300">
                      <Icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-100">{block.label}</span>
                      <span className="mt-1 block text-[10px] leading-4 text-slate-500">{block.detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-white/10 px-4 py-3 text-[10px] leading-4 text-slate-500">
          {card ? "Changes save to this board automatically." : "Your canvas stays clear until you place a block."}
        </div>
      </aside>
    </>
  );
}
