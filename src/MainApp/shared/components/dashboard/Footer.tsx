// =============================================================================
// SECTION: IMPORTS (Load the type used for footer content)
// =============================================================================

import type { ReactNode } from "react";

// =============================================================================
// SECTION: TYPES (Describe the content shown in the footer)
// =============================================================================

export type FooterProps = {
  children: ReactNode;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show the optional dashboard footer)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-FOOTER
 * Keep this label in sync with the component's purpose.
 */
export function Footer({
  children,
}: FooterProps) {
  return (
    <footer
      data-component-id="SA-FOOTER"
      className="
        shrink-0 border-t border-color_3
        bg-color_2/60 px-4 py-3 text-xs
        text-color_5 sm:px-6 lg:px-8
      "
    >
      {children}
    </footer>
  );
}
