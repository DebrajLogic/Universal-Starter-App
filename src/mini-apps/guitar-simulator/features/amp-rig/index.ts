// SA-AMP-RIG-PUBLIC-API — Expose the amp controls and shared signal bus without leaking private files.
export { createSoldanoAmpBus } from "./amp-rig.engine";
export type { SoldanoAmpBus } from "./amp-rig.engine";
export { DEFAULT_SOLDANO_SETTINGS } from "./amp-rig.defaults";
export { SoldanoAmpHead } from "./components/SoldanoAmpHead";
export type { AmpChannel, AmpSettings } from "./amp-rig.types";
