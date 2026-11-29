// ============================================================================
// PUBLIC ZONE LAYOUT
// Shared wrapper for pages visitors can browse without signing in.
// Add the public navigation shell here when it is separated from the controller.
// ============================================================================
import type { ReactNode } from 'react';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
