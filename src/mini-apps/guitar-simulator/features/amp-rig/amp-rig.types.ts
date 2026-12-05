// SA-AMP-RIG-TYPES — Keep the amp's sound controls independent so another instrument can reuse this rig.

export type AmpChannel = "clean" | "crunch" | "overdrive";

export type AmpSettings = {
  channel: AmpChannel;
  preamp: number;
  overdrive: number;
  bass: number;
  mid: number;
  treble: number;
  presence: number;
  master: number;
};
