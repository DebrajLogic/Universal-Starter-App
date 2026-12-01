"use client";

// ============================================================================
// DASHBOARD SHELL
// Connects the reusable dashboard parts and controls their shared state.
// Each part stays independent and receives only the props it needs.
// ============================================================================
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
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
import { ComponentLabelsOverlay, useComponentLabels } from "../ComponentLabels";
import { DeveloperShell } from "../DeveloperShell";
import type { NavigationGroup, SubTab } from "./types";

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
  /** Query parameter used by contextual sub-tabs. Defaults to tabParam for compatibility. */
  subTabParam?: string;
  breadcrumbs?: ReactNode;
  searchSlot?: ReactNode;
  headerActions?: ReactNode;
  sidebarTop?: ReactNode;
  sidebarFooter?: ReactNode;
  bannerSlot?: ReactNode;
  rightDrawerSlot?: ReactNode;
  /** Keep the supporting drawer fixed when its content has its own scroll area. */
  rightDrawerScrollable?: boolean;
  footerSlot?: ReactNode;
  features?: DashboardFeatures;
  /** Responsive padding inside the main content area. Defaults to the existing spacing. */
  contentPadding?: ContentPadding;
  /** Fill a height-constrained parent when the host app provides its own header and footer. */
  heightMode?: "viewport" | "parent";
  /** Set from a server-checked session when the page already knows the role. */
  isSuperAdmin?: boolean;
  /** Compatibility props for dashboards that keep their active tab in local state. */
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  roleLabel?: string;
  sidebarStatus?: ReactNode;
  wrapperClassName?: string;
};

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
  rightDrawerScrollable = true,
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const componentLabels = useComponentLabels(superAdminOverride);
  const enabled = { ...DEFAULT_FEATURES, ...features };
  const visibleGroups = navGroups
    .map((group) => ({ ...group, items: (group.items ?? []).filter(Boolean) }))
    .filter((group) => group.items.length > 0);
  const hasNavigation = enabled.navigation && visibleGroups.length > 0;
  const showSidebar = enabled.sidebar && (
    hasNavigation ||
    (enabled.sidebarTop && !!sidebarTop) ||
    (enabled.sidebarFooter && !!sidebarFooter)
  );
  const showRightDrawer = enabled.rightDrawer && !!rightDrawerSlot;
  const activeTab = searchParams.get(tabParam);
  const activeSubTab = searchParams.get(subTabParam);
  const shellStyle = {
    "--dashboard-accent": brandAccent,
  } as CSSProperties & Record<"--dashboard-accent", string>;

  return (
    <div
      data-component-id="SA-DASHBOARD-SHELL"
      className={(heightMode === "parent" ? "h-full min-h-0" : "h-dvh") + " w-full overflow-hidden bg-color_1 text-color_4 " + wrapperClassName}
      style={shellStyle}
    >
      <MobileDrawer open={showSidebar && enabled.mobileDrawer && mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="[&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed flex h-full min-h-0 w-full">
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
            developerToolsSlot={componentLabels.isSuperAdmin ? <DeveloperShell labelsEnabled={componentLabels.enabled} onToggleLabels={componentLabels.toggle} /> : undefined}
            showNavigation={hasNavigation}
            showTop={enabled.sidebarTop}
            showFooter={enabled.sidebarFooter}
            mobileDrawer={enabled.mobileDrawer}
            mobileOpen={mobileOpen}
            collapsed={collapsed}
            collapsible={enabled.collapsibleSidebar}
            onClose={() => setMobileOpen(false)}
            onToggleCollapsed={() => setCollapsed((value) => !value)}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {enabled.header && (
            <Header
              title={title}
              description={description}
              eyebrow={eyebrow}
              breadcrumbs={enabled.breadcrumbs ? breadcrumbs : undefined}
              searchSlot={enabled.search ? searchSlot : undefined}
              actions={enabled.headerActions ? headerActions : undefined}
              showMenu={showSidebar && enabled.mobileDrawer}
              onOpenMenu={() => setMobileOpen(true)}
            />
          )}

          {enabled.banner && bannerSlot && <Banner>{bannerSlot}</Banner>}

          {enabled.subTabs && (
            <SubTabs tabs={subTabs} activeValue={activeSubTab} accent="var(--dashboard-accent)" />
          )}

          <MainContent
            padding={contentPadding}
            rightDrawer={
              showRightDrawer ? (
                <RightDrawer scrollable={rightDrawerScrollable}>
                  {rightDrawerSlot}
                </RightDrawer>
              ) : undefined
            }
          >
            {children}
          </MainContent>

          {enabled.footer && footerSlot && <Footer>{footerSlot}</Footer>}
        </div>
      </div>
      <ComponentLabelsOverlay enabled={componentLabels.isSuperAdmin && componentLabels.enabled} />
    </div>
  );
}

// ============================================================================
// COMPATIBILITY EXPORTS
// Keep the old public names working while new code uses the short names.
// ============================================================================
export const Dashboard = Shell;
export type DashboardProps = ShellProps;
