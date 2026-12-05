"use client";

import type { TuningName } from "../guitar.types";
import { TUNINGS } from "../guitar.types";

type TuningHeadstockControlProps = {
  tuning: TuningName;
  onTuningChange: (tuning: TuningName) => void;
};

// SA-GS-TUNING-HEADSTOCK-CONTROL — Keep tuning beside the strings, like reaching for the guitar headstock.
export function TuningHeadstockControl({
  tuning,
  onTuningChange,
}: TuningHeadstockControlProps) {
  const tuningNames = Object.keys(TUNINGS) as TuningName[];

  function verticalLabel(name: TuningName) {
    const [first, second] = name === "Standard E"
      ? ["S T D", "E"]
      : name.split(" ");
    return (
      <span className="flex flex-col items-center leading-[0.95]">
        <span>{first.split("").filter((letter) => letter !== " ").join("\n")}</span>
        <span className="mt-1 text-[10px] font-black text-amber-200">{second}</span>
      </span>
    );
  }

  return (
    <aside
      data-component-id="SA-GS-TUNING-HEADSTOCK-CONTROL"
      data-inspector-name="Vertical guitar headstock tuning selector"
      className="flex w-[68px] shrink-0 flex-col items-center gap-2 rounded-xl border border-amber-500/20 bg-gradient-to-b from-amber-950/50 to-zinc-900 px-2 py-3 sm:w-[76px]"
    >
      <span className="flex flex-col items-center text-[9px] font-black uppercase leading-[1.05] tracking-[0.2em] text-amber-300">
        {"TUNING".split("").map((letter, index) => (
          <span key={index}>{letter}</span>
        ))}
      </span>
      <div className="h-px w-7 bg-amber-500/30" />
      {tuningNames.map((name) => (
        <button
          key={name}
          type="button"
          aria-label={"Set guitar tuning to " + name}
          aria-pressed={tuning === name}
          onClick={() => onTuningChange(name)}
          className={
            "flex min-h-[62px] w-full flex-col items-center justify-center rounded-lg border px-1 py-2 text-[9px] font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 " +
            (tuning === name
              ? "border-amber-300 bg-amber-400/20 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.12)]"
              : "border-white/5 bg-black/20 text-zinc-400 hover:border-amber-500/40 hover:text-zinc-100")
          }
        >
          {verticalLabel(name)}
        </button>
      ))}
      <span className="mt-auto pt-1 text-[8px] uppercase tracking-widest text-zinc-600">
        HEAD
      </span>
    </aside>
  );
}
