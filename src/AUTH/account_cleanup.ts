import type { AuthUser } from './auth/auth_contract';

export type AccountCleanup = (user: AuthUser) => Promise<void>;

const cleanupHandlers = new Map<string, AccountCleanup>();

/**
 * Register a mini-app's data cleanup routine.
 * The key is stable per mini-app, so Fast Refresh replaces rather than duplicates it.
 * Return the unregister function for tests or app teardown.
 */
export function registerAccountCleanup(scope: string, cleanup: AccountCleanup): () => void {
  const key = scope.trim();
  if (!key) throw new Error('Account cleanup needs a scope name.');
  cleanupHandlers.set(key, cleanup);
  return () => {
    if (cleanupHandlers.get(key) === cleanup) cleanupHandlers.delete(key);
  };
}

export async function runAccountCleanups(user: AuthUser): Promise<void> {
  // Preserve registration order. If one cleanup fails, stop before deleting the
  // authentication record so the user can retry instead of losing access first.
  for (const cleanup of cleanupHandlers.values()) {
    await cleanup(user);
  }
}
