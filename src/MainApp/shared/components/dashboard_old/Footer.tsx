import type { ReactNode } from "react";

export type FooterProps = {
  children: ReactNode;
  className?: string;
};

// ============================================================================
// FOOTER
// Holds the optional content shown along the bottom of the dashboard.
// ============================================================================
export function Footer({ children, className = "" }: FooterProps) {
  return <div data-component-id="SA-FOOTER" data-inspector-name="Dashboard Footer" data-component="Footer" className={"shrink-0 border-t border-color_3 px-4 py-3 sm:px-6 lg:px-8 " + className}>{children}</div>;
}
