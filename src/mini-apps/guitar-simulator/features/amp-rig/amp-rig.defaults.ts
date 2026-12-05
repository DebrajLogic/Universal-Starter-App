import type { AmpSettings } from "./amp-rig.types";

// SA-AMP-RIG-DEFAULTS — Start with a thick, mid-forward high-gain lead tone.
export const DEFAULT_SOLDANO_SETTINGS: AmpSettings = {
  channel: "overdrive",
  preamp: 8.5,
  overdrive: 8.5,
  bass: 5.8,
  mid: 6.5,
  treble: 5.8,
  presence: 5.2,
  master: 5.5,
};
