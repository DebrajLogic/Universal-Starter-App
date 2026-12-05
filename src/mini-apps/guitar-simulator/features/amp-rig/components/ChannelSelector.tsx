"use client";

import type { AmpChannel } from "../amp-rig.types";

type ChannelSelectorProps = {
  value: AmpChannel;
  onChange: (channel: AmpChannel) => void;
};

const CHANNELS: { id: AmpChannel; label: string; led: string }[] = [
  { id: "clean", label: "Clean", led: "#4ade80" },
  { id: "crunch", label: "Crunch", led: "#fbbf24" },
  { id: "overdrive", label: "Overdrive", led: "#ef4444" },
];

// SA-AMP-RIG-CHANNEL-SELECTOR — Make channel changes feel like a real front-panel switch, with a clear active lamp.
export function ChannelSelector({
  value,
  onChange,
}: ChannelSelectorProps) {
  return (
    <div
      data-component-id="SA-AMP-RIG-CHANNEL-SELECTOR"
      data-inspector-name="Clean crunch and overdrive channel selector"
      role="group"
      aria-label="Amp channel"
      className="flex flex-wrap items-center gap-1 rounded-md border border-black/70 bg-[#171717] p-1 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8)]"
    >
      {CHANNELS.map((channel) => {
        const active = value === channel.id;

        return (
          <button
            key={channel.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(channel.id)}
            className={
              "flex min-h-9 items-center gap-1.5 rounded px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition sm:text-[11px] " +
              (active
                ? "bg-[#c9c5bb] text-[#171717] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),0_1px_3px_rgba(0,0,0,0.5)]"
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100")
            }
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full border border-black/50"
              style={{
                backgroundColor: active ? channel.led : "#333",
                boxShadow: active ? `0 0 8px ${channel.led}` : "inset 0 1px 2px #000",
              }}
            />
            {channel.label}
          </button>
        );
      })}
    </div>
  );
}
