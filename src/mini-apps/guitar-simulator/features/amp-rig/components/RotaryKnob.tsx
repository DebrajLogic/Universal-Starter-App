"use client";

import { useRef } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

type RotaryKnobProps = {
  label: string;
  value: number;
  accent?: string;
  onChange: (next: number) => void;
};

type DragStart = {
  pointerId: number;
  clientY: number;
  value: number;
};

// SA-AMP-RIG-ROTARY-KNOB — Give every amp control the same hardware feel and precise keyboard access.
export function RotaryKnob({
  label,
  value,
  accent = "#d6a85f",
  onChange,
}: RotaryKnobProps) {
  const dragStartRef = useRef<DragStart | null>(null);
  const angle = -135 + (value / 10) * 270;

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    dragStartRef.current = {
      pointerId: event.pointerId,
      clientY: event.clientY,
      value,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const dragStart = dragStartRef.current;
    if (!dragStart || dragStart.pointerId !== event.pointerId) return;

    const delta = (dragStart.clientY - event.clientY) / 14;
    const next = Math.max(
      0,
      Math.min(10, Number((dragStart.value + delta).toFixed(1))),
    );
    onChange(next);
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragStartRef.current?.pointerId === event.pointerId) {
      dragStartRef.current = null;
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 0.5 : 0.1;
    let next = value;

    if (event.key === "ArrowUp" || event.key === "ArrowRight") next += step;
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft") next -= step;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 10;
    else return;

    event.preventDefault();
    onChange(Math.max(0, Math.min(10, Number(next.toFixed(1)))));
  }

  return (
    <div
      data-component-id="SA-AMP-RIG-ROTARY-KNOB"
      data-inspector-name={label + " rotary amp control"}
      className="flex min-w-0 flex-col items-center gap-1.5 select-none"
    >
      <button
        type="button"
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value}
        aria-valuetext={value.toFixed(1) + " out of 10"}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onDoubleClick={() => onChange(5)}
        onKeyDown={handleKeyDown}
        title="Drag up or down · Arrow keys adjust · Double-click resets to 5"
        className="group relative flex h-[66px] w-[66px] touch-none items-center justify-center rounded-full border border-[#77736a] bg-[radial-gradient(circle_at_35%_25%,#77736a_0%,#353535_42%,#171717_75%)] shadow-[0_5px_10px_rgba(0,0,0,0.65),inset_0_1px_2px_rgba(255,255,255,0.35)] transition active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        <span className="absolute inset-[7px] rounded-full border border-black/70 bg-[radial-gradient(circle_at_35%_28%,#383838,#111_72%)] shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)]" />
        <span className="absolute inset-[13px] rounded-full border border-white/10 bg-[linear-gradient(145deg,#292929,#080808)]" />
        <span
          aria-hidden="true"
          className="absolute inset-0"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span
            className="absolute left-1/2 top-[7px] h-[13px] w-[3px] -translate-x-1/2 rounded-full shadow-[0_0_7px_currentColor]"
            style={{ backgroundColor: accent, color: accent }}
          />
        </span>
        <span
          aria-hidden="true"
          className="absolute bottom-[3px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-black/80"
        />
      </button>

      <span className="text-center font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#242321] sm:text-[10px]">
        {label}
      </span>
      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#76501e]">
        {value.toFixed(1)}
      </span>
    </div>
  );
}
