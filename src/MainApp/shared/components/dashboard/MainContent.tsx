// =============================================================================
// SECTION: IMPORTS (Load the content type used by this layout)
// =============================================================================

import type { ReactNode } from "react";

// =============================================================================
// SECTION: TYPES (Describe the content area and its spacing)
// =============================================================================

export type ContentPadding =
  | "none"
  | "compact"
  | "default"
  | "comfortable";

export type MainContentProps = {
  children: ReactNode;
  rightDrawer?: ReactNode;
  padding?: ContentPadding;
};

// =============================================================================
// SECTION: DISPLAY SETTINGS (Choose the spacing for each layout option)
// =============================================================================

const PADDING_CLASSES: Record<ContentPadding, string> = {
  none: "p-0",
  compact: "p-3 sm:p-4",
  default: "p-4 sm:p-6 lg:p-8",
  comfortable: "p-6 sm:p-8 lg:p-10",
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show the page and optional right drawer)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-MAIN-CONTENT
 * Keep this label in sync with the component's purpose.
 */
export function MainContent({
  children,
  rightDrawer,
  padding = "default",
}: MainContentProps) {
  return (
    <div
      data-component-id="SA-MAIN-VIEWPORT"
      className="flex min-h-0 flex-1 overflow-hidden"
    >
      <main
        className={
          "min-h-0 min-w-0 flex-1 overflow-y-auto " +
          "overscroll-contain " +
          PADDING_CLASSES[padding]
        }
      >
        {children}
      </main>

      {rightDrawer}
    </div>
  );
}
