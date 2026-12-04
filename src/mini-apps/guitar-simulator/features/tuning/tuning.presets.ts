// SA-GS-TUNING-PRESETS — Keep common six-string tunings together so the fretboard can switch without losing note accuracy.
export type GuitarTuningPreset = {
  id: string;
  name: string;
  pitches: number[];
};

export const GUITAR_TUNINGS: GuitarTuningPreset[] = [
  { id: "standard", name: "Standard · E A D G B E", pitches: [40, 45, 50, 55, 59, 64] },
  { id: "drop-d", name: "Drop D · D A D G B E", pitches: [38, 45, 50, 55, 59, 64] },
  { id: "dadgad", name: "DADGAD · D A D G A D", pitches: [38, 45, 50, 55, 57, 62] },
  { id: "open-g", name: "Open G · D G D G B D", pitches: [38, 43, 50, 55, 59, 62] },
  { id: "open-d", name: "Open D · D A D F♯ A D", pitches: [38, 45, 50, 54, 57, 62] },
  { id: "open-e", name: "Open E · E B E G♯ B E", pitches: [40, 47, 52, 56, 59, 64] },
  { id: "half-step-down", name: "Half-step down · E♭ A♭ D♭ G♭ B♭ E♭", pitches: [39, 44, 49, 54, 58, 63] },
  { id: "whole-step-down", name: "Whole-step down · D G C F A D", pitches: [38, 43, 48, 53, 57, 62] },
];
