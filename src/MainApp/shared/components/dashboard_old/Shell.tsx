"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { LayoutDashboard } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MainContent } from "./MainContent";
import { SubTabs } from "./SubTabs";
import { MobileDrawer } from "./MobileDrawer";
import { Banner } from "./Banner";
import { RightDrawer } from "./RightDrawer";
import { Footer } from "./Footer";
import type { EnabledFeatures, ShellProps } from "./types";
import { ComponentLabelsOverlay, useComponentLabels } from "../ComponentLabels";
import { DeveloperShell } from "../DeveloperShell";

// ============================================================================
// DEFAULT FEATURES
// These defaults keep the existing dashboard looking and working the same.
// ============================================================================
const DEFAULT_FEATURES: EnabledFeatures = {
  sidebar: true,
  navigation: true,
  header: true,
  subTabs: false,
  rightDrawer: false,
  footer: true,
  footerSlot: true,
  mobileDrawer: false,
  collapsibleSidebar: false,
  searchSlot: false,
  headerActions: true,
  sidebarTop: true,
  sidebarFooter: true,
  bannerSlot: false,
  brandAccent: false,
  hideBannerSlot: false,
  roleBadge: true,
  sidebarSlot: true,
  sidebarStatus: true,
  profileSlot: true,
  statusSlot: true,
};

// ============================================================================
// SHELL
// Connects the smaller parts. Each part can also be used on its own.
// ============================================================================
export function Shell({
  brandName = "Workspace",
  brandSubtitle,
  brandIcon: BrandIcon = LayoutDashboard,
  brandAccent,
  eyebrow,
  title,
  description,
  roleLabel,
  navGroups = [],
  activeItemId,
  onNavigate,
  canAccessNavigationItem,
  sidebarTop,
  sidebarSlot,
  sidebarStatus,
  sidebarFooter,
  headerActions,
  profileSlot,
  statusSlot,
  searchSlot,
  subTabs = [],
  bannerSlot,
  rightDrawerSlot,
  footerSlot,
  features,
  children,
  wrapperClassName = "mt-7",
  heightMode = "viewport",
  isSuperAdmin: superAdminOverride,
}: ShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const componentLabels = useComponentLabels(superAdminOverride);
  const enabled: EnabledFeatures = { ...DEFAULT_FEATURES, ...features } as EnabledFeatures;
  const showMobileDrawer = enabled.mobileDrawer && enabled.sidebar && enabled.navigation && enabled.header;
  const showSidebar = enabled.sidebar;
  const showBanner = enabled.bannerSlot && !enabled.hideBannerSlot && !!bannerSlot;
  const shellStyle = enabled.brandAccent && brandAccent
    ? ({ "--dashboard-shell-accent": brandAccent } as CSSProperties)
    : undefined;
  const sidebarColumnClass = enabled.collapsibleSidebar && collapsed
    ? "lg:grid-cols-[76px_minmax(0,1fr)]"
    : "lg:grid-cols-[248px_minmax(0,1fr)]";

  return (
    <section data-component-id="SA-DASHBOARD-SHELL" data-inspector-name="Dashboard Shell" data-component="Shell" data-source="src/MainApp/shared/components/dashboard/Shell.tsx" className={wrapperClassName + " " + (heightMode === "parent" ? "h-full min-h-0" : "h-[calc(100dvh-11rem)] min-h-0") + " overflow-hidden rounded-2xl border border-color_3 bg-color_1 shadow-sm"} style={shellStyle}>
      {showMobileDrawer && <MobileDrawer open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />}
      <div className={"grid h-full min-h-0 " + (showSidebar ? (showMobileDrawer ? "grid-rows-1 lg:grid-rows-1 " + sidebarColumnClass : "grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1 " + sidebarColumnClass) : "grid-rows-1 grid-cols-1")}>
        {showSidebar && <Sidebar
          brandName={brandName} brandSubtitle={brandSubtitle} brandIcon={BrandIcon}
          groups={navGroups} activeItemId={activeItemId} onNavigate={onNavigate}
          canAccessItem={canAccessNavigationItem} top={sidebarTop}
          content={sidebarSlot} status={sidebarStatus} footer={sidebarFooter}
          developerToolsSlot={componentLabels.isSuperAdmin ? <DeveloperShell labelsEnabled={componentLabels.enabled} onToggleLabels={componentLabels.toggle} /> : undefined}
          features={enabled} mobileDrawer={showMobileDrawer} mobileOpen={mobileNavOpen}
          onMobileOpenChange={setMobileNavOpen} collapsed={collapsed} onCollapsedChange={setCollapsed}
        />}

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          {enabled.header && <Header
            eyebrow={eyebrow} title={title} description={description} roleLabel={roleLabel}
            features={enabled} profile={profileSlot} actions={headerActions}
            search={searchSlot} mobileDrawer={showMobileDrawer} onMobileOpen={() => setMobileNavOpen(true)}
          />}
          {enabled.subTabs && subTabs.length > 0 && <SubTabs items={subTabs}/>}
          {showBanner && <Banner>{bannerSlot}</Banner>}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <MainContent>{children}</MainContent>
            {enabled.rightDrawer && rightDrawerSlot && <RightDrawer>{rightDrawerSlot}</RightDrawer>}
          </div>
          {enabled.statusSlot && statusSlot && <div className="shrink-0 border-t border-color_3 px-4 py-2 sm:px-6 lg:px-8">{statusSlot}</div>}
          {enabled.footer && enabled.footerSlot && footerSlot && <Footer>{footerSlot}</Footer>}
        </div>
      </div>
      <ComponentLabelsOverlay enabled={componentLabels.isSuperAdmin && componentLabels.enabled} />
    </section>
  );
}

// Keep the old component name working for pages that already use it.
export const DashboardShell = Shell;
export type DashboardShellProps = ShellProps;
