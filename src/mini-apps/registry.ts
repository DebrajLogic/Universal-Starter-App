// ============================================================================
// MAINAPP MINI-APP REGISTRY
// The generated manifest contains compile-time imports for installed apps.
// Run the registry generator before dev/build to refresh it from disk.
// ============================================================================

import { MINI_APP_REGISTRY } from './registry.generated';

export function getMiniApp(appName: string) {
  return MINI_APP_REGISTRY[appName] ?? null;
}

export { MINI_APP_REGISTRY };
