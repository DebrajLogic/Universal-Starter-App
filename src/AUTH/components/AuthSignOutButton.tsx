'use client';

import { useState, type ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { ActionButton } from '@/MainApp/ui/ActionButton';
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
    <ActionButton type="button" onClick={handleSignOut} isLoading={busy} loadingText="Signing out…" icon={<LogOut size={15}/>} className={className}>
      {children}
    </ActionButton>
  );
}
