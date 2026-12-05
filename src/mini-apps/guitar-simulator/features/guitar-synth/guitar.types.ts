// SA-GS-GUITAR-TYPES — Keep tuning, pickup, and pluck settings in one place so every guitar control plays the same instrument.

export const TUNINGS = {
  "Standard E": [82.41, 110.0, 146.83, 196.0, 246.94, 329.63],
  "Drop D": [73.42, 110.0, 146.83, 196.0, 246.94, 329.63],
  "Drop C": [65.41, 98.0, 130.81, 174.61, 220.0, 293.66],
  "Drop B": [61.74, 92.5, 123.47, 164.81, 207.65, 277.18],
} as const;

export const STRING_LABELS = {
  "Standard E": ["E2", "A2", "D3", "G3", "B3", "E4"],
  "Drop D": ["D2", "A2", "D3", "G3", "B3", "E4"],
  "Drop C": ["C2", "G2", "C3", "F3", "A3", "D4"],
  "Drop B": ["B1", "F#2", "B2", "E3", "G#3", "C#4"],
} as const;

export type TuningName = keyof typeof TUNINGS;
export type PickupPosition = "neck" | "bridge";

export type AudioSignalPlayback = {
  volume?: number;
  durationSeconds?: number;
  startTime: number;
};

export type AudioSignalProcessor = (
  ctx: AudioContext,
  inputNode: AudioNode,
  playback: AudioSignalPlayback,
) => void;

export type PluckOptions = {
  freq: number;
  pickup: PickupPosition;
  palmMute: boolean;
  volume?: number;
  pickStrength?: number;
  durationSeconds?: number;
  startTime?: number;
};
