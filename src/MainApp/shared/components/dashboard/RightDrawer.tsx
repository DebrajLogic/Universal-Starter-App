// =============================================================================
// SECTION: IMPORTS (Load the type used for drawer content)
// =============================================================================

import type { ReactNode } from "react";

// =============================================================================
// SECTION: TYPES (Describe the content shown in the drawer)
// =============================================================================

export type RightDrawerProps = {
  children: ReactNode;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show supporting content beside the page)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-RIGHT-DRAWER
 * Keep this label in sync with the component's purpose.
 */
export function RightDrawer({
  children,
}: RightDrawerProps) {
  return (
    <aside
      data-component-id="SA-RIGHT-DRAWER"
      className="
        hidden w-[min(28vw,340px)] shrink-0
        overflow-y-auto border-l border-color_3
        bg-color_2/50 p-5 xl:block
      "
    >
      {children}
    </aside>
  );
}
