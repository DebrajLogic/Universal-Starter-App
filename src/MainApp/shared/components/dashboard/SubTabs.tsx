// ============================================================================
// SUB TABS
// Shows the second navigation row for the current dashboard section.
// Each tab owns its label, URL, and selected value.
// ============================================================================
"use client";

import Link from "next/link";
import type { SubTab as SubTabItem } from "./DashboardShell";

export type SubTabsProps = {
  tabs: SubTabItem[];
  activeValue?: string | null;
  accent?: string;
};

export function SubTabs({ tabs, activeValue, accent = "var(--color-color_6)" }: SubTabsProps) {
  if (!tabs.length) return null;

  return (
    <nav aria-label="Workspace sections" className="sticky top-0 z-10 flex shrink-0 gap-1 overflow-x-auto border-b border-color_3 bg-color_1 px-4 pt-2 sm:px-6 lg:px-8">
      {tabs.map((tab) => {
        const selected = activeValue ? activeValue === tab.value : tab.value === tabs[0]?.value;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={selected ? "page" : undefined}
            className={"shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition " + (selected ? "text-color_4" : "border-transparent text-color_5 hover:text-color_4")}
            style={selected ? { borderBottomColor: accent.startsWith("var(") ? accent : accent } : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
