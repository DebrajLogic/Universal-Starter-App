// ============================================================================
// CUSTOMER ZONE LAYOUT
// Shared wrapper for signed-in customer pages. Keep customer navigation and
// route-level access checks here as the customer area is split into pages.
// ============================================================================
import type { ReactNode } from 'react';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
