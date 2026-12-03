"use client";

// ============================================================================
// SA-WB-PALETTE-WIRES-TAB
// Lets people choose the look of the next connection before drawing it.
// ============================================================================
import {
  WHITEBOARD_WIRE_STYLES,
  WHITEBOARD_WIRE_TYPES,
} from "../../../../features/wire-system/wire.config";
import type { WhiteboardWireType } from "../../../../features/wire-system/wire.types";

interface WiresPaletteTabProps {
  selectedWireType: WhiteboardWireType;
  onSelectWireType: (wireType: WhiteboardWireType) => void;
}

/** SA-WB-PALETTE-WIRES-TAB-VIEW — selects a wire style without touching the graph. */
export function WiresPaletteTab({
  selectedWireType,
  onSelectWireType,
}: WiresPaletteTabProps) {
  return (
    <div
      id="whiteboard-palette-wires"
      role="tabpanel"
      aria-label="Wires"
      data-component-id="SA-WB-PALETTE-WIRES-TAB"
      className="space-y-2"
    >
      {WHITEBOARD_WIRE_TYPES.map((wireType) => {
        const wire = WHITEBOARD_WIRE_STYLES[wireType];
        const isSelected = selectedWireType === wireType;

        return (
          <button
            key={wireType}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectWireType(wireType)}
            className={
              "flex w-full items-center gap-2 rounded-lg border px-2.5 py-3 text-left transition "
              + (isSelected
                ? "border-white/35 bg-white/[0.09]"
                : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.06]")
            }
          >
            <span className="flex h-9 w-[68px] shrink-0 items-center justify-center rounded-md bg-slate-950/70">
              <svg viewBox="0 0 64 18" width="64" height="18" aria-hidden="true">
                <path
                  d="M3 9 H61"
                  fill="none"
                  stroke={wire.color}
                  strokeWidth={wire.strokeWidth}
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-slate-100">
                {wire.label}
              </span>
              <span className="mt-0.5 block text-[9px] leading-3 text-slate-500">
                {wire.detail}
              </span>
            </span>
            {isSelected && (
              <span className="shrink-0 rounded-full border border-white/15 px-1.5 py-0.5 text-[8px] font-semibold text-slate-200">
                Selected
              </span>
            )}
          </button>
        );
      })}
      <p className="px-1 pt-1 text-[9px] leading-4 text-slate-500">
        Select a type, then drag from a block's outer edge to another block.
      </p>
    </div>
  );
}
