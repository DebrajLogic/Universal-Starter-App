// ============================================================================
// MAIN CONTENT
// Gives the page its scroll area and places an optional right drawer beside it.
// ============================================================================
import type { ReactNode } from "react";

export type MainContentProps = {
  children: ReactNode;
  rightDrawer?: ReactNode;
};

export function MainContent({ children, rightDrawer }: MainContentProps) {
  return (
    <div data-component-id="SA-MAIN-VIEWPORT" className="flex min-h-0 flex-1 overflow-hidden">
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">{children}</main>
      {rightDrawer}
    </div>
  );
}
