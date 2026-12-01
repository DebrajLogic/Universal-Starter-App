"use client";

// =============================================================================
// SECTION: IMPORTS (Load the tools used to build the sidebar)
// =============================================================================

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { NavigationGroup } from "./types";

// =============================================================================
// SECTION: TYPES (Describe the information the sidebar receives)
// =============================================================================

export type SidebarProps = {
  brandName: string;
  brandSubtitle?: string;
  brandIcon: LucideIcon;
  groups: NavigationGroup[];
  pathname: string;
  activeTab: string | null;
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  tabParam: string;
  topSlot?: ReactNode;
  footerSlot?: ReactNode;
  developerToolsSlot?: ReactNode;
  showNavigation: boolean;
  showTop: boolean;
  showFooter: boolean;
  mobileDrawer: boolean;
  mobileOpen: boolean;
  collapsed: boolean;
  collapsible: boolean;
  onClose: () => void;
  onToggleCollapsed: () => void;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show navigation and dashboard controls)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-SIDEBAR
 * Keep this label in sync with the component's purpose.
 */
export function Sidebar({
  brandName,
  brandSubtitle,
  brandIcon: BrandIcon,
  groups,
  pathname,
  activeTab,
  tabParam,
  activeItemId,
  onNavigate,
  topSlot,
  footerSlot,
  developerToolsSlot,
  showNavigation,
  showTop,
  showFooter,
  mobileDrawer,
  mobileOpen,
  collapsed,
  collapsible,
  onClose,
  onToggleCollapsed,
}: SidebarProps) {
  // Use the compact layout only when the sidebar can be collapsed.
  const compact = collapsed && collapsible;

  return (
    <aside
      data-component-id="SA-SIDEBAR"
      className={[
        mobileDrawer
          ? "fixed inset-y-0 left-0 z-50 h-dvh w-[min(84vw,18rem)]"
          : "relative h-full w-[256px] shrink-0 max-lg:hidden",
        "flex flex-col border-r border-color_3 bg-color_2",
        "transition-transform duration-200",
        mobileDrawer
          ? (mobileOpen ? "translate-x-0" : "-translate-x-full")
          : "",
        "lg:relative lg:z-auto lg:h-full lg:w-[256px]",
        "lg:translate-x-0",
        compact ? "lg:w-[76px]" : "lg:w-[256px]",
      ].join(" ")}
    >
      {/* BRAND HEADER (Show the app name and close control) */}
      <div
        className="
          flex min-h-[76px] items-center justify-between gap-3
          border-b border-color_3 px-4 py-3
        "
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="
              flex h-10 w-10 shrink-0 items-center
              justify-center rounded-xl text-white
            "
            style={{
              backgroundColor: "var(--dashboard-accent)",
            }}
          >
            <BrandIcon size={19} />
          </span>

          {/* Hide the brand text when the sidebar is compact. */}
          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {brandName}
              </p>

              {/* Show the subtitle only when one was provided. */}
              {brandSubtitle && (
                <p className="truncate text-[11px] text-color_5">
                  {brandSubtitle}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="
            rounded-lg p-2 text-color_5
            hover:bg-color_3 lg:hidden
          "
        >
          <X size={17} />
        </button>
      </div>

      {/* TOP SLOT (Show optional content above navigation) */}
      {showTop && topSlot && (
        <div className="border-b border-color_3 p-3">
          {topSlot}
        </div>
      )}

      {/* NAVIGATION (Show links for each dashboard area) */}
      {showNavigation && (
        <nav
          aria-label={brandName + " navigation"}
          className="
            min-h-0 flex-1 space-y-6
            overflow-y-auto p-3
          "
        >
          {groups.map((group, index) => (
            <div key={group.label || index}>
              {/* Show group titles when the sidebar is expanded. */}
              {group.label && !compact && (
                <p
                  className="
                    mb-2 px-3 text-[10px] font-bold
                    uppercase tracking-[0.15em] text-color_5
                  "
                >
                  {group.label}
                </p>
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  // Use a dashboard icon when an item has no icon.
                  const Icon = item.icon ?? LayoutDashboard;

                  // Read the path and query values from the item link.
                  const [itemPath, itemQuery = ""] =
                    (item.href ?? "#").split("?");

                  // Check whether this link matches the active tab.
                  const itemTab = new URLSearchParams(
                    itemQuery
                  ).get(tabParam);

                  // Mark the current item using the selected route or ID.
                  const selected = activeItemId
                    ? activeItemId === item.id
                    : pathname === itemPath &&
                      (itemTab ? activeTab === itemTab : true);

                  return (
                    <Link
                      key={item.id}
                      href={item.href ?? "#"}
                      title={compact ? item.label : undefined}
                      aria-current={
                        selected ? "page" : undefined
                      }
                      onClick={(event) => {
                        // Keep local navigation from changing the page link.
                        if (!item.href || onNavigate) {
                          event.preventDefault();
                        }

                        onNavigate?.(item.id);
                        onClose();
                      }}
                      className={
                        "flex items-center gap-3 rounded-xl " +
                        "px-3 py-2.5 text-xs font-semibold transition " +
                        (
                          selected
                            ? "text-white shadow-sm"
                            : "text-color_5 hover:bg-color_3 " +
                              "hover:text-color_4"
                        )
                      }
                      style={
                        selected
                          ? {
                              backgroundColor:
                                "var(--dashboard-accent)",
                            }
                          : undefined
                      }
                    >
                      <Icon
                        size={17}
                        className="shrink-0"
                      />

                      {/* Hide item names when the sidebar is compact. */}
                      {!compact && (
                        <span className="min-w-0 flex-1 truncate">
                          {item.label}
                        </span>
                      )}

                      {!compact && item.badge}
                    </Link>
                  );
                })}
              </div>

              {/* Place developer tools under their matching group. */}
              {group.label?.toLowerCase() === "developer" &&
                developerToolsSlot}
            </div>
          ))}

          {/* Add a Developer group when no matching group exists. */}
          {developerToolsSlot &&
            !groups.some(
              (group) =>
                group.label?.toLowerCase() === "developer"
            ) && (
              <div>
                <p
                  className="
                    mb-2 px-3 text-[10px] font-bold
                    uppercase tracking-[0.15em] text-color_5
                  "
                >
                  Developer
                </p>
                {developerToolsSlot}
              </div>
            )}
        </nav>
      )}

      {/* DEVELOPER TOOLS (Show tools when navigation is hidden) */}
      {!showNavigation && developerToolsSlot && (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <p
            className="
              mb-2 px-3 text-[10px] font-bold
              uppercase tracking-[0.15em] text-color_5
            "
          >
            Developer
          </p>
          {developerToolsSlot}
        </div>
      )}

      {/* FOOTER SLOT (Show optional content at the bottom) */}
      {showFooter && footerSlot && (
        <div className="border-t border-color_3 p-3">
          {footerSlot}
        </div>
      )}

      {/* COLLAPSE CONTROL (Let users shrink the desktop sidebar) */}
      {collapsible && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="
            hidden items-center justify-center
            border-t border-color_3 p-3
            text-color_5 hover:bg-color_3 lg:flex
          "
          aria-label={
            compact ? "Expand sidebar" : "Collapse sidebar"
          }
        >
          {compact ? (
            <ChevronRight size={17} />
          ) : (
            <ChevronLeft size={17} />
          )}
        </button>
      )}
    </aside>
  );
}
