// ============================================================================
// FOOTER
// Displays the optional footer slot at the bottom of the dashboard workspace.
// ============================================================================
import type { ReactNode } from "react";

export type FooterProps = { children: ReactNode };

export function Footer({ children }: FooterProps) {
  return <footer data-component-id="SA-FOOTER" className="shrink-0 border-t border-color_3 bg-color_2/60 px-4 py-3 text-xs text-color_5 sm:px-6 lg:px-8">{children}</footer>;
}
