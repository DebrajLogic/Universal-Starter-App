// =============================================================================
// SECTION: IMPORTS (Load links and the shared tab type)
// =============================================================================
"use client";

import Link from "next/link";
import type { SubTab } from "./types";

// =============================================================================
// SECTION: TYPES (Describe the tabs shown under a dashboard section)
// =============================================================================

export type SubTabsProps = {
  tabs: SubTab[];
  activeValue?: string | null;
  accent?: string;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show the tabs for the current section)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-SUB-TABS
 * Keep this label in sync with the component's purpose.
 */
export function SubTabs({
  tabs,
  activeValue,
  accent = "var(--color-color_6)",
}: SubTabsProps) {
  // Do not show a tab bar when this section has no tabs.
  if (!tabs.length) return null;

  return (
    <nav
      data-component-id="SA-SUB-TABS"
      aria-label="Workspace sections"
      className="
        sticky top-0 z-10 flex shrink-0 gap-1
        overflow-x-auto border-b border-color_3
        bg-color_1 px-4 pt-2 sm:px-6 lg:px-8
      "
    >
      {tabs.map((tab) => {
        // Select the active tab, or the first tab by default.
        const selected = activeValue
          ? activeValue === tab.value
          : tab.value === tabs[0]?.value;

        // Use the tab icon only when one was provided.
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={selected ? "page" : undefined}
            className={
              "inline-flex shrink-0 items-center gap-2 " +
              "border-b-2 px-3 py-3 text-xs font-semibold " +
              "transition " +
              (
                selected
                  ? "text-color_4"
                  : "border-transparent text-color_5 " +
                    "hover:text-color_4"
              )
            }
            style={
              selected
                ? { borderBottomColor: accent }
                : undefined
            }
          >
            {Icon && (
              <Icon
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            )}
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
