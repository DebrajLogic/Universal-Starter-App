"use client";

import { motion } from "motion/react";
import type { MidiNote, NoteLength } from "../sequencer.types";
import { getNoteName, getNotesAtStep } from "../sequencer.utils";

type MidiPianoRollProps = {
  notes: MidiNote[];
  playhead: number;
  noteLength: NoteLength;
  onNoteLengthChange: (length: NoteLength) => void;
  onToggleNote: (pitch: number, step: number) => void;
};

// SA-GS-MIDI-PIANO-ROLL — Give every note a clear place on the beat grid, with fast click-to-edit controls.
export function MidiPianoRoll({
  notes,
  playhead,
  noteLength,
  onNoteLengthChange,
  onToggleNote,
}: MidiPianoRollProps) {
  const pitches = Array.from({ length: 25 }, (_, index) => 72 - index);

  return (
    <section data-component-id="SA-GS-MIDI-PIANO-ROLL" data-inspector-name="MIDI piano roll editor" className="overflow-hidden rounded-2xl border border-white/10 bg-[#11151b] shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">MIDI editor</p>
          <h2 className="mt-1 text-lg font-semibold text-white">Build your riff, one note at a time</h2>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-400">
          Note length
          <select value={noteLength} onChange={(event) => onNoteLengthChange(Number(event.target.value) as NoteLength)} className="rounded-lg border border-white/10 bg-[#202832] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400">
            <option value={1}>1/16</option>
            <option value={2}>1/8</option>
            <option value={4}>1/4</option>
            <option value={8}>1/2</option>
          </select>
        </label>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[58px_repeat(32,minmax(0,1fr))] border-b border-white/10 bg-[#171e26]">
            <div className="sticky left-0 z-20 flex items-center justify-center bg-[#171e26] text-[10px] font-semibold uppercase tracking-wider text-slate-500">Note</div>
            {Array.from({ length: 32 }, (_, step) => (
              <div key={step} className={`flex h-9 items-center justify-center text-[10px] font-semibold ${step % 4 === 0 ? "border-l border-white/20 text-slate-300" : "border-l border-white/[0.04] text-slate-600"} ${step === playhead ? "bg-emerald-400/15 text-emerald-300" : ""}`}>
                {step % 16 === 0 ? `Bar ${Math.floor(step / 16) + 1}` : step % 4 === 0 ? step % 16 / 4 + 1 : ""}
              </div>
            ))}
          </div>

          {pitches.map((pitch) => (
            <div key={pitch} className="grid grid-cols-[58px_repeat(32,minmax(0,1fr))]">
              <div className={`sticky left-0 z-10 flex h-7 items-center justify-center border-b border-r border-white/10 text-[10px] font-medium ${pitch % 12 === 0 ? "bg-[#26313b] text-emerald-200" : "bg-[#1a222b] text-slate-400"}`}>
                {getNoteName(pitch)}
              </div>
              {Array.from({ length: 32 }, (_, step) => {
                const activeNote = getNotesAtStep(notes, pitch, step);
                const isStart = Boolean(activeNote && activeNote.start === step);
                return (
                  <button
                    key={step}
                    type="button"
                    aria-label={`${getNoteName(pitch)}, step ${step + 1}${activeNote ? ", remove note" : ", add note"}`}
                    onClick={() => onToggleNote(pitch, step)}
                    className={`relative h-7 border-b border-l border-white/[0.055] transition-colors duration-100 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 ${step % 4 === 0 ? "border-l-white/20" : ""} ${step === playhead ? "bg-emerald-300/[0.08]" : "hover:bg-white/[0.07]"} ${activeNote ? "bg-emerald-400/25 hover:bg-emerald-300/35" : ""}`}
                  >
                    {isStart && activeNote && (
                      <motion.span
                        layoutId={activeNote.id}
                        initial={{ scaleX: 0.75, opacity: 0.6 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        className="absolute inset-y-1 left-0.5 right-0.5 rounded-sm border border-emerald-300/70 bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.2)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-slate-500 sm:px-5">
        <span>Click an empty cell to add a note. Click a note to remove it.</span>
        <span>2 bars · 4/4 time · 16 steps per bar</span>
      </div>
    </section>
  );
}
