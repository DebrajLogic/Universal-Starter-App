'use client';

// ============================================================================
// CONTENT LIBRARY — CURRENT USER HOOK
// Reads the signed-in account through MainApp Auth. It does not read storage
// or depend on the active authentication provider directly.
// ============================================================================

import { useEffect, useState } from 'react';
import { auth, type AuthUser } from '@/MainApp';

export function useLibraryUser() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingUser, setCheckingUser] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const currentUser = await auth.getCurrentUser();
        if (active) setUser(currentUser);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setCheckingUser(false);
      }
    }

    void loadUser();

    const refreshUser = () => {
      setCheckingUser(true);
      void loadUser();
    };

    window.addEventListener('usa-auth-change', refreshUser);
    window.addEventListener('storage', refreshUser);

    return () => {
      active = false;
      window.removeEventListener('usa-auth-change', refreshUser);
      window.removeEventListener('storage', refreshUser);
    };
  }, []);

  return { user, checkingUser, setUser };
}
