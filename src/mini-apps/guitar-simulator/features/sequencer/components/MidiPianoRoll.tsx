"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion } from "motion/react";
import type { MidiNote } from "../sequencer.types";
import { TUNINGS, type TuningName } from "../../guitar-synth/guitar.types";
import { getNoteName } from "../sequencer.utils";

type DragMode = "create" | "move" | "resize";

type ActiveDrag = {
  noteId: string | null;
  mode: DragMode;
  originX: number;
  originY: number;
  start: number;
  duration: number;
  pitch: number;
  lastPreviewPitch: number;
};

type DraftNote = {
  pitch: number;
  start: number;
  duration: number;
};

type MidiPianoRollProps = {
  notes: MidiNote[];
  playhead: number;
  tuning: TuningName;
  onCreateNote: (pitch: number, step: number, duration: number) => void;
  onUpdateNote: (
    noteId: string,
    changes: Partial<Pick<MidiNote, "pitch" | "start" | "duration">>,
  ) => void;
  onPreviewNote: (pitch: number) => void;
};

// SA-GS-MIDI-PIANO-ROLL — Let players draw note lengths directly on the beat grid.
export function MidiPianoRoll({
  notes,
  playhead,
  tuning,
  onCreateNote,
  onUpdateNote,
  onPreviewNote,
}: MidiPianoRollProps) {
  // Derive the visible keyboard from the active open-string tuning.
  // The roll spans every open string through the 12th fret of the highest string.
  const openStringPitches = TUNINGS[tuning].map((frequency) =>
    Math.round(69 + 12 * Math.log2(frequency / 440)),
  );
  const lowestPitch = Math.min(...openStringPitches);
  const highestPitch = Math.max(...openStringPitches) + 12;
  const pitches = Array.from(
    { length: highestPitch - lowestPitch + 1 },
    (_, index) => highestPitch - index,
  );
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<DraftNote | null>(null);

  function getStepWidth() {
    const bounds = gridRef.current?.getBoundingClientRect();
    return bounds ? (bounds.width - 58) / 32 : 1;
  }

  function beginCreate(
    pitch: number,
    step: number,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) {
    event.preventDefault();

    dragRef.current = {
      noteId: null,
      mode: "create",
      originX: event.clientX,
      originY: event.clientY,
      start: step,
      duration: 1,
      pitch,
      lastPreviewPitch: pitch,
    };

    setDraftNote({ pitch, start: step, duration: 1 });
    onPreviewNote(pitch);
    gridRef.current?.setPointerCapture(event.pointerId);
  }

  function beginNoteDrag(
    note: MidiNote,
    mode: "move" | "resize",
    event: ReactPointerEvent<HTMLElement>,
  ) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedNoteId(note.id);
    onPreviewNote(note.pitch);

    dragRef.current = {
      noteId: note.id,
      mode,
      originX: event.clientX,
      originY: event.clientY,
      start: note.start,
      duration: note.duration,
      pitch: note.pitch,
      lastPreviewPitch: note.pitch,
    };

    gridRef.current?.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const grid = gridRef.current;

    if (!drag || !grid) return;

    const bounds = grid.getBoundingClientRect();
    const stepWidth = getStepWidth();
    const stepDelta = Math.round(
      (event.clientX - drag.originX) / stepWidth,
    );

    if (drag.mode === "create") {
      const pointerStep = Math.floor(
        (event.clientX - bounds.left - 58) / stepWidth,
      );
      const duration = Math.max(
        1,
        Math.min(32 - drag.start, pointerStep - drag.start + 1),
      );

      drag.duration = duration;
      setDraftNote({
        pitch: drag.pitch,
        start: drag.start,
        duration,
      });
      return;
    }

    if (!drag.noteId) return;

    if (drag.mode === "resize") {
      onUpdateNote(drag.noteId, {
        duration: Math.max(
          1,
          Math.min(32 - drag.start, drag.duration + stepDelta),
        ),
      });
      return;
    }

    const pitchDelta = -Math.round(
      (event.clientY - drag.originY) / 28,
    );
    const nextPitch = Math.max(
      lowestPitch,
      Math.min(highestPitch, drag.pitch + pitchDelta),
    );

    onUpdateNote(drag.noteId, {
      pitch: nextPitch,
      start: Math.max(
        0,
        Math.min(32 - drag.duration, drag.start + stepDelta),
      ),
    });

    if (nextPitch !== drag.lastPreviewPitch) {
      drag.lastPreviewPitch = nextPitch;
      onPreviewNote(nextPitch);
    }
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.mode === "create") {
      onCreateNote(drag.pitch, drag.start, drag.duration);
      setDraftNote(null);
    } else if (drag.noteId) {
      const changedNote = notes.find((note) => note.id === drag.noteId);
      if (changedNote) onPreviewNote(changedNote.pitch);
    }

    dragRef.current = null;

    const grid = gridRef.current;
    if (grid?.hasPointerCapture(event.pointerId)) {
      grid.releasePointerCapture(event.pointerId);
    }
  }

  function cancelDrag() {
    dragRef.current = null;
    setDraftNote(null);
  }

  return (
    <section
      data-component-id="SA-GS-MIDI-PIANO-ROLL"
      data-inspector-name="Draw, move, resize, and preview MIDI notes"
      className="overflow-hidden rounded-2xl border border-white/10 bg-[#10151c] shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-300">
            MIDI editor
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Shape your riff on the grid
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Click or drag to draw · Drag a note to move · Pull its edge to resize
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] font-semibold text-emerald-200">{tuning}</span>
          <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-400">
            {getNoteName(lowestPitch)} – {getNoteName(highestPitch)} · 12-fret range
          </span>
        </div>
      </div>

      <div className="max-h-[680px] overflow-auto overscroll-contain">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[58px_repeat(32,minmax(0,1fr))] border-b border-white/10 bg-[#171f29]">
            <div className="sticky left-0 z-20 flex items-center justify-center bg-[#171f29] text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Pitch
            </div>
            {Array.from({ length: 32 }, (_, step) => (
              <div
                key={step}
                className={
                  "flex h-10 items-center justify-center border-l text-[10px] font-semibold " +
                  (step % 16 === 0
                    ? "border-l-emerald-400/50 text-emerald-200"
                    : step % 4 === 0
                      ? "border-l-white/20 text-slate-300"
                      : "border-l-white/[0.055] text-slate-600") +
                  (step === playhead ? " bg-emerald-400/15" : "")
                }
              >
                {step % 16 === 0
                  ? "BAR " + (Math.floor(step / 16) + 1)
                  : step % 4 === 0
                    ? String((step % 16) / 4 + 1)
                    : ""}
              </div>
            ))}
          </div>

          <div
            ref={gridRef}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={cancelDrag}
            className="relative"
          >
            {pitches.map((pitch) => (
              <div
                key={pitch}
                className="relative grid h-7 grid-cols-[58px_repeat(32,minmax(0,1fr))]"
              >
                <div
                  className={
                    "sticky left-0 z-10 flex h-7 items-center justify-center border-b border-r border-white/10 text-[10px] font-medium " +
                    (pitch % 12 === 0
                      ? "bg-[#26333d] text-emerald-200"
                      : "bg-[#19222c] text-slate-400")
                  }
                >
                  {getNoteName(pitch)}
                </div>

                {Array.from({ length: 32 }, (_, step) => (
                  <button
                    key={step}
                    type="button"
                    data-midi-grid-cell
                    aria-label={
                      "Draw " + getNoteName(pitch) + " at step " + (step + 1)
                    }
                    onPointerDown={(event) =>
                      beginCreate(pitch, step, event)
                    }
                    className={
                      "h-7 touch-none border-b border-l border-white/[0.055] transition-colors focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 " +
                      (step % 4 === 0 ? "border-l-white/20 " : "") +
                      (step === playhead
                        ? "bg-emerald-300/[0.09]"
                        : "hover:bg-white/[0.07]")
                    }
                  />
                ))}

                {notes
                  .filter((note) => note.pitch === pitch)
                  .map((note) => (
                    <motion.button
                      key={note.id}
                      type="button"
                      layout
                      initial={{ opacity: 0, scaleX: 0.85 }}
                      animate={{ opacity: 1, scaleX: 1 }}
                      onPointerDown={(event) =>
                        beginNoteDrag(note, "move", event)
                      }
                      onClick={() => {
                        setSelectedNoteId(note.id);
                        onPreviewNote(note.pitch);
                      }}
                      aria-label={
                        "Move " + getNoteName(note.pitch) +
                        " note, " + note.duration + " steps long. " +
                        "Drag the right edge to resize."
                      }
                      className={
                        "relative z-20 my-1 flex h-5 touch-none items-center overflow-hidden rounded border px-1 text-left text-[9px] font-bold text-[#062016] shadow-[0_0_12px_rgba(52,211,153,0.18)] " +
                        (selectedNoteId === note.id
                          ? "border-white bg-emerald-300"
                          : "border-emerald-200/70 bg-emerald-400") +
                        " cursor-grab active:cursor-grabbing"
                      }
                      style={{
                        gridColumn: (note.start + 2) + " / span " + note.duration,
                        gridRow: 1,
                      }}
                    >
                      <span className="pointer-events-none truncate">
                        {getNoteName(note.pitch)}
                      </span>
                      <span
                        role="presentation"
                        onPointerDown={(event) =>
                          beginNoteDrag(note, "resize", event)
                        }
                        className="absolute right-0 top-0 h-full w-2 cursor-ew-resize border-l border-emerald-950/30 bg-emerald-200/70"
                        aria-hidden="true"
                      />
                    </motion.button>
                  ))}

                {draftNote?.pitch === pitch && (
                  <div
                    className="pointer-events-none relative z-30 my-1 h-5 rounded border border-dashed border-emerald-200 bg-emerald-300/40"
                    style={{
                      gridColumn:
                        (draftNote.start + 2) + " / span " + draftNote.duration,
                      gridRow: 1,
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-slate-500 sm:px-5">
        <span>
          Drag across empty space to draw a longer note. Notes snap to each
          sixteenth beat.
        </span>
        <span>2 bars · 4/4 time · 16 steps per bar</span>
      </div>
    </section>
  );
}
