"use client";

import type { PickupPosition } from "../guitar.types";

type AmpControlsBarProps = {
  pickup: PickupPosition;
  palmMute: boolean;
  onPickupToggle: () => void;
  onPalmMuteToggle: () => void;
};

// SA-GS-AMP-CONTROLS-BAR — Keep pickup tone and palm muting close while the guitar stays in view.
export function AmpControlsBar({
  pickup,
  palmMute,
  onPickupToggle,
  onPalmMuteToggle,
}: AmpControlsBarProps) {
  return (
    <header
      data-component-id="SA-GS-AMP-CONTROLS-BAR"
      data-inspector-name="Pickup tone and palm-mute controls"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4"
    >
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          Clean Electric Guitar Synth
        </h1>
        <p className="text-xs text-zinc-400">
          Real-time Karplus–Strong string physics · Zero samples
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={onPickupToggle}
          aria-pressed={pickup === "bridge"}
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-medium text-amber-300 transition hover:bg-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          Pickup: {pickup === "neck" ? "Neck (Glassy)" : "Bridge (Twang)"}
        </button>

        <button
          type="button"
          onClick={onPalmMuteToggle}
          aria-pressed={palmMute}
          className={`rounded-lg border px-3 py-2 font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300 ${
            palmMute
              ? "border-rose-500 bg-rose-500/20 text-rose-300"
              : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
          }`}
        >
          Palm Mute: {palmMute ? "ON" : "OFF"}
        </button>
      </div>
    </header>
  );
}
