import { AUTH_SWITCHES } from '@/AUTH/config/auth_switches';
import type { AuthContract, AuthUser } from './auth_contract';
import { runAccountCleanups } from '../account_cleanup';
import { authDemo } from './auth_services/auth_demo';
import { authLocalSession } from './auth_services/auth_local_session';
import { authOAuth } from './auth_services/auth_oauth';

// =============================================================================
// AUTH SWITCHBOARD
// Mini-apps import this stable facade. Provider details stay behind this file.
// =============================================================================
function getActiveAuth(): AuthContract {
  if (AUTH_SWITCHES.local_session) return authLocalSession;
  if (AUTH_SWITCHES.oauth) return authOAuth;
  if (AUTH_SWITCHES.demo) return authDemo;

  throw new Error('No auth provider is turned ON in src/AUTH/config/auth_switches.ts');
}

const provider = getActiveAuth();

export const auth: AuthContract = {
  getCurrentUser: () => provider.getCurrentUser(),
  signUp: (name, email, password) => provider.signUp(name, email, password),
  signIn: (email, password) => provider.signIn(email, password),
  changePassword: (currentPassword, newPassword) => provider.changePassword(currentPassword, newPassword),
  signOut: () => provider.signOut(),
  async deleteAccount() {
    const user: AuthUser | null = await provider.getCurrentUser();
    if (user) await runAccountCleanups(user);
    await provider.deleteAccount();
  },
};
