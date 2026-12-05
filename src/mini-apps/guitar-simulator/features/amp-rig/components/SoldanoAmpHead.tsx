"use client";

import type { AmpSettings } from "../amp-rig.types";
import { ChannelSelector } from "./ChannelSelector";
import { RotaryKnob } from "./RotaryKnob";

type SoldanoAmpHeadProps = {
  amp: AmpSettings;
  isEnabled: boolean;
  onChange: (next: AmpSettings) => void;
  onToggleEnabled: () => void;
};

// SA-AMP-RIG-SOLDANO-AMP-HEAD — Keep amp tone controls visible and let players bypass the amp without muting the guitar.
export function SoldanoAmpHead({
  amp,
  isEnabled,
  onChange,
  onToggleEnabled,
}: SoldanoAmpHeadProps) {
  function setKnob(
    key: Exclude<keyof AmpSettings, "channel">,
    value: number,
  ) {
    onChange({ ...amp, [key]: value });
  }

  const jewelColor =
    !isEnabled
      ? "#52525b"
      : amp.channel === "overdrive"
        ? "#ef4444"
        : amp.channel === "crunch"
          ? "#fbbf24"
          : "#4ade80";

  return (
    <section
      data-component-id="SA-AMP-RIG-SOLDANO-AMP-HEAD"
      data-inspector-name="SLO-inspired high-gain tube amp head with dry bypass"
      aria-label="High-gain amplifier controls"
      className="overflow-hidden rounded-xl border-2 border-[#45433f] bg-[#171717] p-2 shadow-[0_18px_45px_rgba(0,0,0,0.55)] sm:p-3"
    >
      <div className="rounded-lg border border-black/80 bg-[linear-gradient(110deg,#242424,#111_42%,#242424)] px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border border-black/70"
              style={{
                backgroundColor: jewelColor,
                boxShadow: isEnabled ? `0 0 13px ${jewelColor}` : "none",
              }}
            />
            <div>
              <div className="font-serif text-xl font-black italic tracking-[0.16em] text-[#e7e2d7] sm:text-2xl">
                SOLO-100
              </div>
              <div className="font-mono text-[8px] tracking-[0.24em] text-zinc-500 sm:text-[9px]">
                SUPER LEAD OVERDRIVE · 100 WATT
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={isEnabled}
              onClick={onToggleEnabled}
              className={
                "min-h-9 rounded-md border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 " +
                (isEnabled
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                  : "border-zinc-600 bg-zinc-800 text-zinc-300 hover:bg-zinc-700")
              }
            >
              Amp {isEnabled ? "ON" : "BYPASS"}
            </button>
            <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-zinc-500">
              CHANNEL
            </span>
            <ChannelSelector
              value={amp.channel}
              onChange={(channel) => onChange({ ...amp, channel })}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2">
          <span
            aria-hidden="true"
            className="relative flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#77736a] bg-[#090909] shadow-inner"
          >
            <span className="h-2 w-2 rounded-full bg-[#c9c5bb]" />
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500">
            Instrument input
          </span>
          <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500">
            {isEnabled ? "Tube preamp · 4×12 cabinet" : "Dry guitar · amp bypassed"}
          </span>
        </div>
      </div>

      <div className="mt-2 rounded-md border border-[#8b877c] bg-[linear-gradient(115deg,#d1cec4_0%,#aaa79e_28%,#d4d1c8_54%,#aaa79e_100%)] p-3 text-[#242321] shadow-[inset_0_1px_2px_rgba(255,255,255,0.7),inset_0_-2px_4px_rgba(0,0,0,0.25)] sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1.55fr_1fr]">
          <div className="rounded border border-black/15 bg-black/[0.045] px-2 py-3">
            <div className="mb-3 text-center font-mono text-[9px] font-black tracking-[0.22em] text-[#45433e]">
              PREAMP
            </div>
            <div className="grid grid-cols-2 gap-1">
              <RotaryKnob
                label="Preamp"
                value={amp.preamp}
                onChange={(value) => setKnob("preamp", value)}
              />
              <RotaryKnob
                label="Overdrive"
                value={amp.overdrive}
                accent="#b83b32"
                onChange={(value) => setKnob("overdrive", value)}
              />
            </div>
          </div>

          <div className="rounded border border-black/15 bg-black/[0.045] px-2 py-3">
            <div className="mb-3 text-center font-mono text-[9px] font-black tracking-[0.22em] text-[#45433e]">
              TONE STACK
            </div>
            <div className="grid grid-cols-3 gap-1">
              <RotaryKnob
                label="Bass"
                value={amp.bass}
                onChange={(value) => setKnob("bass", value)}
              />
              <RotaryKnob
                label="Middle"
                value={amp.mid}
                onChange={(value) => setKnob("mid", value)}
              />
              <RotaryKnob
                label="Treble"
                value={amp.treble}
                onChange={(value) => setKnob("treble", value)}
              />
            </div>
          </div>

          <div className="rounded border border-black/15 bg-black/[0.045] px-2 py-3">
            <div className="mb-3 text-center font-mono text-[9px] font-black tracking-[0.22em] text-[#45433e]">
              MASTER / PRESENCE
            </div>
            <div className="grid grid-cols-2 gap-1">
              <RotaryKnob
                label="Master"
                value={amp.master}
                accent="#4f8062"
                onChange={(value) => setKnob("master", value)}
              />
              <RotaryKnob
                label="Presence"
                value={amp.presence}
                onChange={(value) => setKnob("presence", value)}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded border border-black/15 bg-black/[0.045] px-3 py-3">
            <div className="text-center font-mono text-[9px] font-black tracking-[0.22em] text-[#45433e]">
              STATUS
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-3">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full border border-black/50"
                style={{
                  backgroundColor: jewelColor,
                  boxShadow: isEnabled ? `0 0 10px ${jewelColor}` : "none",
                }}
              />
              <span className="font-mono text-[10px] font-black uppercase tracking-[0.14em]">
                {isEnabled ? amp.channel : "bypassed"}
              </span>
            </div>
            <div className="text-center font-mono text-[8px] tracking-[0.16em] text-[#56534c]">
              12AX7 · V30 STYLE
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 font-mono text-[8px] uppercase tracking-[0.15em] text-zinc-600">
        <span>Vertical drag · Arrow keys · Double-click knob to reset</span>
        <span>Signal path: preamp → power → cabinet</span>
      </div>
    </section>
  );
}
