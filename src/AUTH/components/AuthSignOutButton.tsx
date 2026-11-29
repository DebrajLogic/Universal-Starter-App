'use client';

import { useState, type ReactNode } from 'react';
import { LogOut, LoaderCircle } from 'lucide-react';
import { logoutMainAppUser } from '@/MainApp/data/auth.actions';

interface AuthSignOutButtonProps {
  redirectTo?: string;
  className?: string;
  children?: ReactNode;
  onError?: (message: string) => void;
  onStart?: () => void;
}

export function AuthSignOutButton({
  redirectTo = '/login',
  className = '',
  children = 'Sign out',
  onError,
  onStart,
}: AuthSignOutButtonProps) {
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    if (busy) return;
    onStart?.();
    setBusy(true);
    try {
      await logoutMainAppUser();
      window.dispatchEvent(new Event('usa-auth-change'));
      window.location.assign(redirectTo);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Sign out failed.');
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={() => void handleSignOut()} disabled={busy} className={className}>
      {busy ? <LoaderCircle size={15} className="animate-spin"/> : <LogOut size={15}/>}
      {busy ? 'Signing out…' : children}
    </button>
  );
}
