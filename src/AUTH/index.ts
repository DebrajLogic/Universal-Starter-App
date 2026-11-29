// ============================================================================
// AUTH PUBLIC API — CLIENT-SAFE
// Location: src/AUTH/index.ts
// Purpose: Route auth calls through server actions and the MainApp JSON session.
// Provider code stays on the server; browser components never touch localStorage.
// ============================================================================

import {
  changeMainAppPassword,
  deleteMainAppAccount,
  getCurrentMainAppUser,
  loginMainAppUser,
  logoutMainAppUser,
  registerMainAppUser,
} from "@/MainApp/data/auth.actions";

const roleRank = { public: 0, user: 1, admin: 2, super_admin: 3 } as const;

export const auth = {
  getCurrentUser: getCurrentMainAppUser,
  signIn: loginMainAppUser,
  login: loginMainAppUser,
  signUp: registerMainAppUser,
  register: registerMainAppUser,
  signOut: logoutMainAppUser,
  logout: logoutMainAppUser,
  changePassword: changeMainAppPassword,
  deleteAccount: deleteMainAppAccount,
  hasAccess(userRole: keyof typeof roleRank | null | undefined, requiredRole: keyof typeof roleRank) {
    return userRole ? roleRank[userRole] >= roleRank[requiredRole] : requiredRole === "public";
  },
};

export { registerAccountCleanup } from "./account_cleanup";
export type { AuthUser } from "@/MainApp/server";
