// ============================================================================
// ADMIN ZONE LAYOUT
// Shared wrapper for staff-only pages. Keep strict role checks and admin shell
// here when the current admin controller is split into focused pages.
// ============================================================================
import type { ReactNode } from 'react';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
