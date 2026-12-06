// SA-GS-GUITAR-TYPES — Keep tuning, pickup, and pluck settings in one place so every guitar control plays the same instrument.

export { TUNINGS, STRING_LABELS } from "../../shared/guitar-tuning";
export type { TuningName } from "../../shared/guitar-tuning";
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
