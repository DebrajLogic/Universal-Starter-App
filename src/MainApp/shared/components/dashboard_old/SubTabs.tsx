"use client";

import Link from "next/link";
import type { SubTab } from "./types";

// ============================================================================
// SUB-TABS
// Optional page-level tabs. They sit directly below the main header.
// ============================================================================
export type SubTabsProps = {
  items: SubTab[];
  ariaLabel?: string;
  className?: string;
};

export function SubTabs({ items, ariaLabel = "Dashboard sub-tabs", className = "" }: SubTabsProps) {
  return <nav data-component-id="SA-SUB-TABS" aria-label={ariaLabel} data-inspector-name="Dashboard Sub-tabs" className={"flex shrink-0 gap-1 overflow-x-auto border-b border-color_3 px-4 sm:px-6 lg:px-8 " + className}>{items.map((item) => <Link key={item.id} href={item.href} aria-current={item.active ? "page" : undefined} className={"shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition " + (item.active ? "border-color_6 text-color_4" : "border-transparent text-color_5 hover:text-color_4")}>{item.label}</Link>)}</nav>;
}
