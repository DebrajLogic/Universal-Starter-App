// ============================================================================
// MAINAPP MINI-APP REGISTRY
// Generated manifests keep app pages and optional app layouts behind one door.
// ============================================================================

import {
  MINI_APP_LAYOUT_REGISTRY,
  MINI_APP_REGISTRY,
} from "./registry.generated";

export function getMiniApp(appName: string) {
  return MINI_APP_REGISTRY[appName] ?? null;
}

export function getMiniAppLayout(appName: string) {
  return MINI_APP_LAYOUT_REGISTRY[appName] ?? null;
}

export { MINI_APP_LAYOUT_REGISTRY, MINI_APP_REGISTRY };
