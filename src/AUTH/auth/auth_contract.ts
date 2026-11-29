// =============================================================================
// UNIVERSAL USER SHAPE & AUTH RULES (Every adapter must follow this)
// =============================================================================

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
}

export interface AuthContract {
  getCurrentUser(): Promise<AuthUser | null>;
  signUp(name: string, email: string, password: string): Promise<AuthUser>;
  signIn(email: string, password: string): Promise<AuthUser>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  /** Provider-level account removal. Call through the shared auth facade so cleanup hooks run first. */
  deleteAccount(): Promise<void>;
  signOut(): Promise<void>;
}
