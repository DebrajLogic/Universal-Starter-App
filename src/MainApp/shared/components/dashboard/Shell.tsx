"use client";

// =============================================================================
// SECTION: IMPORTS (Load the tools and dashboard parts used below)
// =============================================================================

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  usePathname,
  useSearchParams,
} from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MainContent } from "./MainContent";
import type { ContentPadding } from "./MainContent";
import { SubTabs } from "./SubTabs";
import { RightDrawer } from "./RightDrawer";
import { Footer } from "./Footer";
import { MobileDrawer } from "./MobileDrawer";
import { Banner } from "./Banner";
import {
  ComponentLabelsOverlay,
  useComponentLabels,
} from "../ComponentLabels";
import { DeveloperShell } from "../DeveloperShell";
import type {
  NavigationGroup,
  SubTab,
} from "./types";

// =============================================================================
// SECTION: TYPES (Describe the options the dashboard shell can receive)
// =============================================================================

export type DashboardFeatures = {
  sidebar?: boolean;
  header?: boolean;
  navigation?: boolean;
  mobileDrawer?: boolean;
  collapsibleSidebar?: boolean;
  breadcrumbs?: boolean;
  subTabs?: boolean;
  search?: boolean;
  headerActions?: boolean;
  sidebarTop?: boolean;
  sidebarFooter?: boolean;
  banner?: boolean;
  rightDrawer?: boolean;
  footer?: boolean;
};

export type ShellProps = {
  children: ReactNode;
  brandName?: string;
  brandSubtitle?: string;
  brandIcon?: LucideIcon;
  brandAccent?: string;
  title?: string;
  description?: string;
  eyebrow?: string;
  navGroups?: NavigationGroup[];
  subTabs?: SubTab[];
  tabParam?: string;
  /** Query key used by contextual tabs. Defaults to tabParam. */
  subTabParam?: string;
  breadcrumbs?: ReactNode;
  searchSlot?: ReactNode;
  headerActions?: ReactNode;
  sidebarTop?: ReactNode;
  sidebarFooter?: ReactNode;
  bannerSlot?: ReactNode;
  rightDrawerSlot?: ReactNode;
  footerSlot?: ReactNode;
  features?: DashboardFeatures;
  /** Responsive padding inside the main content area. */
  contentPadding?: ContentPadding;
  /** Fill a parent that already has its own header and footer. */
  heightMode?: "viewport" | "parent";
  /** Set this when the page already knows the signed-in role. */
  isSuperAdmin?: boolean;
  /** Keep the active tab in local state for older dashboards. */
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  roleLabel?: string;
  sidebarStatus?: ReactNode;
  wrapperClassName?: string;
};

// =============================================================================
// SECTION: DEFAULTS (Keep every dashboard part enabled unless changed)
// =============================================================================

const DEFAULT_FEATURES: Required<DashboardFeatures> = {
  sidebar: true,
  header: true,
  navigation: true,
  mobileDrawer: true,
  collapsibleSidebar: false,
  breadcrumbs: true,
  subTabs: true,
  search: true,
  headerActions: true,
  sidebarTop: true,
  sidebarFooter: true,
  banner: true,
  rightDrawer: true,
  footer: true,
};

// =============================================================================
// SECTION: MAIN COMPONENT (Join the dashboard parts into one layout)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-SHELL
 * Keep this label in sync with the component's purpose.
 */
export function Shell({
  children,
  brandName = "Workspace",
  brandSubtitle,
  brandIcon = LayoutDashboard,
  brandAccent = "var(--color-color_6)",
  title,
  description,
  eyebrow,
  navGroups = [],
  subTabs = [],
  tabParam = "tab",
  subTabParam = tabParam,
  breadcrumbs,
  searchSlot,
  headerActions,
  sidebarTop,
  sidebarFooter,
  bannerSlot,
  rightDrawerSlot,
  footerSlot,
  features,
  contentPadding = "default",
  heightMode = "viewport",
  isSuperAdmin: superAdminOverride,
  activeItemId,
  onNavigate,
  sidebarStatus,
  wrapperClassName = "",
}: ShellProps) {
  // Read the current page address for active navigation.
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Track whether the mobile menu is open.
  const [mobileOpen, setMobileOpen] = useState(false);

  // Track whether the desktop sidebar is collapsed.
  const [collapsed, setCollapsed] = useState(false);

  // Check whether the signed-in user can use the component labels.
  const componentLabels = useComponentLabels(superAdminOverride);

  // Apply the requested feature settings over the default settings.
  const enabled = { ...DEFAULT_FEATURES, ...features };

  // Remove empty navigation groups before showing the sidebar.
  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: (group.items ?? []).filter(Boolean),
    }))
    .filter((group) => group.items.length > 0);

  // Show navigation only when it is enabled and has items.
  const hasNavigation =
    enabled.navigation && visibleGroups.length > 0;

  // Show the sidebar when it has visible content to display.
  const showSidebar =
    enabled.sidebar &&
    (
      hasNavigation ||
      (enabled.sidebarTop && !!sidebarTop) ||
      (enabled.sidebarFooter && !!sidebarFooter)
    );

  // Show the right drawer only when it has content.
  const showRightDrawer =
    enabled.rightDrawer && !!rightDrawerSlot;

  // Read the active tab names from the page address.
  const activeTab = searchParams.get(tabParam);
  const activeSubTab = searchParams.get(subTabParam);

  // Pass the selected brand color to the dashboard parts.
  const shellStyle = {
    "--dashboard-accent": brandAccent,
  } as CSSProperties & Record<"--dashboard-accent", string>;

  return (
    <div
      data-component-id="SA-DASHBOARD-SHELL"
      className={
        (
          heightMode === "parent"
            ? "h-full min-h-0"
            : "h-dvh"
        ) +
        " w-full overflow-hidden bg-color_1 text-color_4 " +
        wrapperClassName
      }
      style={shellStyle}
    >
      {/* MOBILE DRAWER (Show the menu on small screens) */}
      <MobileDrawer
        open={
          showSidebar &&
          enabled.mobileDrawer &&
          mobileOpen
        }
        onClose={() => setMobileOpen(false)}
      />

      <div
        className={
          "[&_button]:cursor-pointer " +
          "[&_button:disabled]:cursor-not-allowed " +
          "flex h-full min-h-0 w-full"
        }
      >
        {/* SIDEBAR (Show navigation and optional sidebar tools) */}
        {showSidebar && (
          <Sidebar
            brandName={brandName}
            brandSubtitle={brandSubtitle}
            brandIcon={brandIcon}
            groups={visibleGroups}
            pathname={pathname}
            activeTab={activeTab}
            activeItemId={activeItemId}
            onNavigate={onNavigate}
            tabParam={tabParam}
            topSlot={sidebarTop}
            footerSlot={sidebarFooter ?? sidebarStatus}
            developerToolsSlot={
              componentLabels.isSuperAdmin ? (
                <DeveloperShell
                  labelsEnabled={componentLabels.enabled}
                  onToggleLabels={componentLabels.toggle}
                />
              ) : undefined
            }
            showNavigation={hasNavigation}
            showTop={enabled.sidebarTop}
            showFooter={enabled.sidebarFooter}
            mobileDrawer={enabled.mobileDrawer}
            mobileOpen={mobileOpen}
            collapsed={collapsed}
            collapsible={enabled.collapsibleSidebar}
            onClose={() => setMobileOpen(false)}
            onToggleCollapsed={() => {
              setCollapsed((value) => !value);
            }}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* HEADER (Show the title and page actions) */}
          {enabled.header && (
            <Header
              title={title}
              description={description}
              eyebrow={eyebrow}
              breadcrumbs={
                enabled.breadcrumbs
                  ? breadcrumbs
                  : undefined
              }
              searchSlot={
                enabled.search
                  ? searchSlot
                  : undefined
              }
              actions={
                enabled.headerActions
                  ? headerActions
                  : undefined
              }
              showMenu={
                showSidebar && enabled.mobileDrawer
              }
              onOpenMenu={() => setMobileOpen(true)}
            />
          )}

          {/* BANNER (Show an optional page message) */}
          {enabled.banner && bannerSlot && (
            <Banner>{bannerSlot}</Banner>
          )}

          {/* SUB-TABS (Show links for the current section) */}
          {enabled.subTabs && (
            <SubTabs
              tabs={subTabs}
              activeValue={activeSubTab}
              accent="var(--dashboard-accent)"
            />
          )}

          {/* MAIN CONTENT (Show the selected page and side drawer) */}
          <MainContent
            padding={contentPadding}
            rightDrawer={
              showRightDrawer ? (
                <RightDrawer>{rightDrawerSlot}</RightDrawer>
              ) : undefined
            }
          >
            {children}
          </MainContent>

          {/* FOOTER (Show an optional footer area) */}
          {enabled.footer && footerSlot && (
            <Footer>{footerSlot}</Footer>
          )}
        </div>
      </div>

      {/* COMPONENT LABELS (Show labels when the tool is enabled) */}
      <ComponentLabelsOverlay
        enabled={
          componentLabels.isSuperAdmin &&
          componentLabels.enabled
        }
      />
    </div>
  );
}

// =============================================================================
// SECTION: COMPATIBILITY EXPORTS (Keep older import names working)
// =============================================================================

export const Dashboard = Shell;
export type DashboardProps = ShellProps;
