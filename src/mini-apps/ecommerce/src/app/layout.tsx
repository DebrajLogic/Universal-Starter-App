// ============================================================================
// E-COMMERCE MINI-APP ROOT LAYOUT
// Mirrors the root layout in a standalone Next.js app. MainApp owns the real
// HTML/body shell; this layout owns only the E-Commerce route subtree.
// ============================================================================
import type { ReactNode } from 'react';

export default function EcommerceRootLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
