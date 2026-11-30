import type { ReactNode } from "react";

export type RightDrawerProps = {
  children: ReactNode;
  className?: string;
  width?: string;
  label?: string;
};

// ============================================================================
// RIGHT DRAWER
// Holds optional supporting content beside the main page content.
// ============================================================================
export function RightDrawer({
  children,
  className = "",
  width = "w-[min(28vw,340px)]",
  label = "Dashboard supporting content",
}: RightDrawerProps) {
  return <aside data-component-id="SA-RIGHT-DRAWER" aria-label={label} data-inspector-name="Dashboard Right Drawer" data-component="RightDrawer" className={"hidden " + width + " shrink-0 overflow-y-auto border-l border-color_3 bg-color_2/50 p-5 xl:block " + className}>{children}</aside>;
}
