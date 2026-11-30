import type { ReactNode } from "react";

// ============================================================================
// MAIN CONTENT
// This is the central, scrollable page area. Page content always goes here.
// ============================================================================
export type MainContentProps = {
  children: ReactNode;
  className?: string;
};

export function MainContent({ children, className = "" }: MainContentProps) {
  return <main data-component-id="SA-MAIN-VIEWPORT" data-inspector-name="Dashboard Main Content" data-component="MainContent" data-source="src/MainApp/shared/components/dashboard/MainContent.tsx" className={"min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8 " + className}>{children}</main>;
}
