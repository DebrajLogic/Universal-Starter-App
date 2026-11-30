import type { ReactNode } from "react";

export type BannerProps = {
  children: ReactNode;
  className?: string;
};

// ============================================================================
// BANNER
// A simple place for a page alert, announcement, or other banner content.
// ============================================================================
export function Banner({ children, className = "" }: BannerProps) {
  return <div data-component-id="SA-BANNER" data-inspector-name="Dashboard Banner" data-component="Banner" className={"shrink-0 px-4 pt-4 sm:px-6 lg:px-8 " + className}>{children}</div>;
}
