// ============================================================================
// RIGHT DRAWER
// Holds optional supporting content beside the main page on wide screens.
// ============================================================================
import type { ReactNode } from "react";

export type RightDrawerProps = {
  children: ReactNode;
  scrollable?: boolean;
};

export function RightDrawer({ children, scrollable = true }: RightDrawerProps) {
  // Let each dashboard choose whether the drawer scrolls or stays fixed.
  return (
    <aside
      data-component-id="SA-RIGHT-DRAWER"
      className={
        "hidden h-full min-h-0 w-[min(28vw,340px)] shrink-0 " +
        (scrollable ? "overflow-y-auto" : "overflow-hidden") +
        " border-l border-color_3 bg-color_2/50 p-5 xl:block"
      }
    >
      {children}
    </aside>
  );
}
