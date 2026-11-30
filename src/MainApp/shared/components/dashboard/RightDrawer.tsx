// ============================================================================
// RIGHT DRAWER
// Holds optional supporting content beside the main page on wide screens.
// ============================================================================
import type { ReactNode } from "react";

export type RightDrawerProps = { children: ReactNode };

export function RightDrawer({ children }: RightDrawerProps) {
  return <aside data-component-id="SA-RIGHT-DRAWER" className="hidden w-[min(28vw,340px)] shrink-0 overflow-y-auto border-l border-color_3 bg-color_2/50 p-5 xl:block">{children}</aside>;
}
