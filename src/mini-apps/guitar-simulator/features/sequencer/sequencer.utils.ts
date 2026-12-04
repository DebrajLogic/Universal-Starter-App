import type { MidiNote } from "./sequencer.types";

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

// SA-GS-MIDI-UTILS — Turn MIDI pitch numbers into readable note names for the editor.
export function getNoteName(pitch: number) {
  return `${NOTE_NAMES[pitch % 12]} ${Math.floor(pitch / 12) - 1}`;
}

export function getNotesAtStep(notes: MidiNote[], pitch: number, step: number) {
  return notes.find((note) => note.pitch === pitch && step >= note.start && step < note.start + note.duration);
}

export function createStarterPattern(): MidiNote[] {
  return [
    { id: "starter-1", pitch: 64, start: 0, duration: 2, velocity: 0.82 },
    { id: "starter-2", pitch: 67, start: 4, duration: 2, velocity: 0.76 },
    { id: "starter-3", pitch: 69, start: 8, duration: 2, velocity: 0.82 },
    { id: "starter-4", pitch: 67, start: 12, duration: 2, velocity: 0.76 },
    { id: "starter-5", pitch: 71, start: 16, duration: 2, velocity: 0.82 },
    { id: "starter-6", pitch: 69, start: 20, duration: 2, velocity: 0.76 },
    { id: "starter-7", pitch: 67, start: 24, duration: 2, velocity: 0.82 },
    { id: "starter-8", pitch: 64, start: 28, duration: 4, velocity: 0.9 },
  ];
}
