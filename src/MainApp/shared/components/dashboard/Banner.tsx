// ============================================================================
// BANNER
// Gives the optional dashboard message slot consistent spacing.
// ============================================================================
import type { ReactNode } from "react";

export type BannerProps = { children: ReactNode };

export function Banner({ children }: BannerProps) {
  return <div data-component-id="SA-BANNER" className="shrink-0 px-4 pt-4 sm:px-6 lg:px-8">{children}</div>;
}
