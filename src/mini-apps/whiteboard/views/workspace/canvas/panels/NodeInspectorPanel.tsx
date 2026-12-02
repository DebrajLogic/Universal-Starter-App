"use client";

// ============================================================================
// SA-WHITEBOARD-NODE-INSPECTOR
// Lets people rename a selected block and explain what it does.
// The inspector edits the board model, never a real project file or folder.
// ============================================================================
import { Trash2, X } from "lucide-react";
import type {
  WhiteboardCardNode,
  WhiteboardSpineNode,
} from "../../../../features/node-system/node.types";

interface NodeInspectorPanelProps {
  node: WhiteboardCardNode | WhiteboardSpineNode | null;
  isOpen: boolean;
  onChange: (id: string, patch: { title?: string; subtitle?: string; description?: string }) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function NodeInspectorPanel({
  node, isOpen, onChange, onDelete, onClose,
}: NodeInspectorPanelProps) {
  const isEditable = node?.type === "whiteboard";

  return (
    <aside
      data-component-id="SA-WHITEBOARD-NODE-INSPECTOR"
      className={`absolute inset-y-0 right-0 z-20 w-[min(84vw,270px)] border-l border-color_3 bg-[#111722] p-4 shadow-2xl transition-transform lg:relative lg:z-0 lg:w-64 lg:shrink-0 lg:translate-x-0 lg:shadow-none ${isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}
      aria-label="Block inspector"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-200">Inspector</p>
          <p className="mt-1 text-[10px] text-slate-500">{node ? "Selected block" : "Nothing selected"}</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close inspector">
          <X size={16} />
        </button>
      </div>

      {!node ? (
        <div className="mt-6 rounded-lg border border-dashed border-white/10 p-4 text-xs leading-5 text-slate-500">
          Select a block to edit its name and notes.
        </div>
      ) : !isEditable ? (
        <div className="mt-6 rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs leading-5 text-slate-300">
          This is a structural spine. It keeps the architecture branches aligned.
        </div>
      ) : (
        <>
          <label className="mt-6 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Block name
            <input
              value={node.data.title}
              onChange={(event) => onChange(node.id, { title: event.target.value })}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </label>
          <label className="mt-4 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Short description
            <input
              value={node.data.subtitle}
              onChange={(event) => onChange(node.id, { subtitle: event.target.value })}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </label>
          <label className="mt-4 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Notes
            <textarea
              value={node.data.description}
              onChange={(event) => onChange(node.id, { description: event.target.value })}
              rows={5}
              className="mt-2 w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs leading-5 text-slate-100 outline-none focus:border-cyan-400"
            />
          </label>
          {node.data.kind !== "root" && (
          <button
            type="button"
            onClick={() => onDelete(node.id)}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
          >
            <Trash2 size={14} />
            Delete block
          </button>
          )}
        </>
      )}
    </aside>
  );
}
