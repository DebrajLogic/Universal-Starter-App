// SA-GS-SEQUENCER-TYPES — Keep MIDI note data small, clear, and independent from the UI.
export type MidiNote = {
  id: string;
  pitch: number;
  start: number;
  duration: number;
  velocity: number;
};

export type NoteLength = 1 | 2 | 4 | 8;
