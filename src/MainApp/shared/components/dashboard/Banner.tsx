// =============================================================================
// SECTION: IMPORTS (Load the type used for banner content)
// =============================================================================

import type { ReactNode } from "react";

// =============================================================================
// SECTION: TYPES (Describe the content shown in the banner)
// =============================================================================

export type BannerProps = {
  children: ReactNode;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Add spacing around the page message)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-BANNER
 * Keep this label in sync with the component's purpose.
 */
export function Banner({
  children,
}: BannerProps) {
  return (
    <div
      data-component-id="SA-BANNER"
      className="
        shrink-0 px-4 pt-4 sm:px-6 lg:px-8
      "
    >
      {children}
    </div>
  );
}
