"use client";

import { TUNINGS, type TuningName } from "../guitar.types";

const CHROMATIC_NOTE_NAMES = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
] as const;

type PowerChordSelectorProps = {
  tuning: TuningName;
  onPlayChord: (
    rootName: string,
    rootFrequency: number,
    fifthFrequency: number,
  ) => void;
};

// SA-GS-POWER-CHORD-SELECTOR — Give players twelve one-tap power chords that follow the guitar's active tuning.
export function PowerChordSelector({
  tuning,
  onPlayChord,
}: PowerChordSelectorProps) {
  // Start the twelve-note row on the lowest open string, then walk each semitone.
  const lowestStringFrequency = TUNINGS[tuning][0];
  const lowestPitch = Math.round(
    69 + 12 * Math.log2(lowestStringFrequency / 440),
  );
  const firstNoteIndex = ((lowestPitch % 12) + 12) % 12;

  const chordNotes = Array.from({ length: 12 }, (_, offset) => {
    const noteIndex = (firstNoteIndex + offset) % 12;
    const rootFrequency =
      lowestStringFrequency * Math.pow(2, offset / 12);

    return {
      name: CHROMATIC_NOTE_NAMES[noteIndex],
      rootFrequency,
      fifthFrequency: rootFrequency * Math.pow(2, 7 / 12),
    };
  });

  return (
    <section
      data-component-id="SA-GS-POWER-CHORD-SELECTOR"
      data-inspector-name="Tuning-aware twelve-note power chord selector"
      aria-label="Power chords"
      className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-950/25 via-zinc-900 to-zinc-950 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
            Power Chords
          </span>
          <span className="text-xs text-zinc-500">Root + fifth</span>
        </div>
        <span className="text-xs font-semibold text-zinc-400">
          {tuning} tuning
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {chordNotes.map((note, index) => (
          <button
            key={note.name}
            type="button"
            aria-label={`Play ${note.name} power chord`}
            onClick={() =>
              onPlayChord(
                note.name,
                note.rootFrequency,
                note.fifthFrequency,
              )
            }
            className="group flex min-h-[62px] flex-col items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-2 py-2 transition hover:border-amber-400/60 hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 active:scale-[0.98]"
          >
            <span className="font-mono text-lg font-bold text-zinc-100 transition group-hover:text-amber-200">
              {note.name}
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
              {note.name}5
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
