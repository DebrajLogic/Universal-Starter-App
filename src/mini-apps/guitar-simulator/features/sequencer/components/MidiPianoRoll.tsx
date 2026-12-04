"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion } from "motion/react";
import type { MidiNote, NoteLength } from "../sequencer.types";
import { getNoteName } from "../sequencer.utils";

type DragMode = "move" | "resize";

type ActiveDrag = {
  noteId: string;
  mode: DragMode;
  originX: number;
  originY: number;
  start: number;
  duration: number;
  pitch: number;
  lastPreviewPitch: number;
};

type MidiPianoRollProps = {
  notes: MidiNote[];
  playhead: number;
  noteLength: NoteLength;
  onNoteLengthChange: (length: NoteLength) => void;
  onCreateNote: (pitch: number, step: number) => void;
  onUpdateNote: (
    noteId: string,
    changes: Partial<Pick<MidiNote, "pitch" | "start" | "duration">>,
  ) => void;
  onPreviewNote: (pitch: number) => void;
};

// SA-GS-MIDI-PIANO-ROLL — Let players add, move, resize, and hear notes as they edit.
export function MidiPianoRoll({
  notes,
  playhead,
  noteLength,
  onNoteLengthChange,
  onCreateNote,
  onUpdateNote,
  onPreviewNote,
}: MidiPianoRollProps) {
  const pitches = Array.from({ length: 25 }, (_, index) => 72 - index);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  function beginDrag(
    note: MidiNote,
    mode: DragMode,
    event: ReactPointerEvent<HTMLButtonElement>,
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

    if (!drag || !grid) {
      return;
    }

    const bounds = grid.getBoundingClientRect();
    const stepWidth = (bounds.width - 58) / 32;
    const stepDelta = Math.round(
      (event.clientX - drag.originX) / stepWidth,
    );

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
      48,
      Math.min(72, drag.pitch + pitchDelta),
    );

    onUpdateNote(drag.noteId, {
      pitch: nextPitch,
      start: Math.max(
        0,
        Math.min(32 - drag.duration, drag.start + stepDelta),
      ),
    });

    // Preview once per new pitch row so dragging sounds like playing the note.
    if (nextPitch !== drag.lastPreviewPitch) {
      drag.lastPreviewPitch = nextPitch;
      onPreviewNote(nextPitch);
    }
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (!drag) {
      return;
    }

    const changedNote = notes.find((note) => note.id === drag.noteId);

    if (changedNote) {
      onPreviewNote(changedNote.pitch);
    }

    dragRef.current = null;

    const grid = gridRef.current;
    if (grid?.hasPointerCapture(event.pointerId)) {
      grid.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <section
      data-component-id="SA-GS-MIDI-PIANO-ROLL"
      data-inspector-name="MIDI piano roll editor with drag and live preview"
      className="overflow-hidden rounded-2xl border border-white/10 bg-[#11151b] shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
            MIDI editor
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Build your riff, one note at a time
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Click to add · Drag to move · Pull the right edge to resize · Hear notes as you edit
          </p>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-400">
          New note length
          <select
            value={noteLength}
            onChange={(event) =>
              onNoteLengthChange(Number(event.target.value) as NoteLength)
            }
            className="rounded-lg border border-white/10 bg-[#202832] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
          >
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
            <div className="sticky left-0 z-20 flex items-center justify-center bg-[#171e26] text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Note
            </div>
            {Array.from({ length: 32 }, (_, step) => (
              <div
                key={step}
                className={\`flex h-9 items-center justify-center text-[10px] font-semibold \${
                  step % 4 === 0
                    ? "border-l border-white/20 text-slate-300"
                    : "border-l border-white/[0.04] text-slate-600"
                } \${step === playhead ? "bg-emerald-400/15 text-emerald-300" : ""}\`}
              >
                {step % 16 === 0
                  ? \`Bar \${Math.floor(step / 16) + 1}\`
                  : step % 4 === 0
                    ? (step % 16) / 4 + 1
                    : ""}
              </div>
            ))}
          </div>

          <div
            ref={gridRef}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
          >
            {pitches.map((pitch) => (
              <div
                key={pitch}
                className="relative grid h-7 grid-cols-[58px_repeat(32,minmax(0,1fr))]"
              >
                <div
                  className={\`sticky left-0 z-10 flex h-7 items-center justify-center border-b border-r border-white/10 text-[10px] font-medium \${
                    pitch % 12 === 0
                      ? "bg-[#26313b] text-emerald-200"
                      : "bg-[#1a222b] text-slate-400"
                  }\`}
                >
                  {getNoteName(pitch)}
                </div>

                {Array.from({ length: 32 }, (_, step) => (
                  <button
                    key={step}
                    type="button"
                    aria-label={\`Add \${getNoteName(pitch)} at step \${step + 1}\`}
                    onClick={() => onCreateNote(pitch, step)}
                    className={\`h-7 border-b border-l border-white/[0.055] transition-colors duration-100 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 \${
                      step % 4 === 0 ? "border-l-white/20" : ""
                    } \${step === playhead ? "bg-emerald-300/[0.08]" : "hover:bg-white/[0.07]"}\`}
                  />
                ))}

                {notes
                  .filter((note) => note.pitch === pitch)
                  .map((note) => (
                    <motion.button
                      key={note.id}
                      type="button"
                      layout
                      initial={{ opacity: 0, scaleX: 0.8 }}
                      animate={{ opacity: 1, scaleX: 1 }}
                      onPointerDown={(event) =>
                        beginDrag(note, "move", event)
                      }
                      onClick={() => {
                        setSelectedNoteId(note.id);
                        onPreviewNote(note.pitch);
                      }}
                      aria-label={\`Move \${getNoteName(note.pitch)} note, duration \${note.duration} steps. Drag right edge to resize.\`}
                      className={\`relative z-20 my-1 flex h-5 touch-none items-center justify-between overflow-hidden rounded-sm border px-1 text-[9px] font-bold text-[#062016] shadow-[0_0_12px_rgba(52,211,153,0.2)] \${
                        selectedNoteId === note.id
                          ? "border-white bg-emerald-300"
                          : "border-emerald-300/70 bg-emerald-400"
                      } cursor-grab active:cursor-grabbing\`}
                      style={{
                        gridColumn: \`\${note.start + 2} / span \${note.duration}\`,
                        gridRow: 1,
                      }}
                    >
                      <span className="pointer-events-none truncate">
                        {getNoteName(note.pitch)}
                      </span>
                      <span
                        role="presentation"
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          beginDrag(
                            note,
                            "resize",
                            event as unknown as ReactPointerEvent<HTMLButtonElement>,
                          );
                        }}
                        className="absolute right-0 top-0 h-full w-2 cursor-ew-resize border-l border-emerald-950/30 bg-emerald-200/60"
                        aria-hidden="true"
                      />
                    </motion.button>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-slate-500 sm:px-5">
        <span>
          Drag a note to change its pitch or beat. Drag its right edge to change its length.
        </span>
        <span>2 bars · 4/4 time · 16 steps per bar</span>
      </div>
    </section>
  );
}
