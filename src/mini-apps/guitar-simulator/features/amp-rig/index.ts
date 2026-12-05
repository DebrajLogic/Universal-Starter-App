// SA-AMP-RIG-PUBLIC-API — Expose the amp controls and sound engine without leaking private component files.
export { DEFAULT_SOLDANO_SETTINGS } from "./amp-rig.defaults";
export { routeThroughSoldanoAmp } from "./amp-rig.engine";
export { SoldanoAmpHead } from "./components/SoldanoAmpHead";
export type { AmpChannel, AmpSettings } from "./amp-rig.types";
