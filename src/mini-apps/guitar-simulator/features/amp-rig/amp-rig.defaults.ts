import type { AmpSettings } from "./amp-rig.types";

// SA-AMP-RIG-DEFAULTS — Start on the high-gain channel with a ready-to-play lead tone.
export const DEFAULT_SOLDANO_SETTINGS: AmpSettings = {
  channel: "overdrive",
  preamp: 7.5,
  overdrive: 8.0,
  bass: 6.5,
  mid: 5.5,
  treble: 7.0,
  presence: 6.8,
  master: 5.5,
};
