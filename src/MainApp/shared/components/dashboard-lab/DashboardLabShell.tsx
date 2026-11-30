"use client";

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LayoutDashboard, Menu, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type DashboardLabNavItem = {
  id: string;
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: ReactNode;
};

export type DashboardLabNavGroup = {
  label?: string;
  items: DashboardLabNavItem[];
};

export type DashboardLabSubTab = {
  id: string;
  label: string;
  value: string;
  href: string;
};

export type DashboardLabFeatures = {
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

export type DashboardLabShellProps = {
  children: ReactNode;
  brandName?: string;
  brandSubtitle?: string;
  brandIcon?: LucideIcon;
  brandAccent?: string;
  title?: string;
  description?: string;
  eyebrow?: string;
  navGroups?: DashboardLabNavGroup[];
  subTabs?: DashboardLabSubTab[];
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
  footerSlot?: ReactNode;
  features?: DashboardLabFeatures;
  /** Fill a height-constrained parent when the host app provides its own header and footer. */
  heightMode?: "viewport" | "parent";
};

const DEFAULT_FEATURES: Required<DashboardLabFeatures> = {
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

export function DashboardLabShell({
  children,
  brandName = "Workspace",
  brandSubtitle,
  brandIcon: BrandIcon = LayoutDashboard,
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
  heightMode = "viewport",
}: DashboardLabShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const enabled = { ...DEFAULT_FEATURES, ...features };
  const visibleGroups = navGroups
    .map((group) => ({ ...group, items: (group.items ?? []).filter(Boolean) }))
    .filter((group) => group.items.length > 0);
  const hasNavigation = enabled.navigation && visibleGroups.length > 0;
  const showSidebar = enabled.sidebar && (hasNavigation || (enabled.sidebarTop && !!sidebarTop) || (enabled.sidebarFooter && !!sidebarFooter));
  const showRightDrawer = enabled.rightDrawer && !!rightDrawerSlot;
  const activeTab = searchParams.get(tabParam);
  const activeSubTab = searchParams.get(subTabParam);
  const shellStyle = { "--dashboard-lab-accent": brandAccent } as CSSProperties & Record<"--dashboard-lab-accent", string>;
  const sidebarWidth = collapsed && enabled.collapsibleSidebar ? "lg:w-[76px]" : "lg:w-[256px]";

  return (
    <div className={(heightMode === "parent" ? "h-full min-h-0" : "h-dvh") + " w-full overflow-hidden bg-color_1 text-color_4"} style={shellStyle}>
      {showSidebar && enabled.mobileDrawer && mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
        />
      )}

      <div className="[&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed flex h-full min-h-0 w-full">
        {showSidebar && (
          <aside className={[
            enabled.mobileDrawer
              ? "fixed inset-y-0 left-0 z-50 h-dvh w-[min(84vw,18rem)]"
              : "relative h-full w-[256px] shrink-0 max-lg:hidden",
            "flex flex-col border-r border-color_3 bg-color_2 transition-transform duration-200",
            enabled.mobileDrawer ? (mobileOpen ? "translate-x-0" : "-translate-x-full") : "",
            "lg:relative lg:z-auto lg:h-full lg:w-[256px] lg:translate-x-0",
            sidebarWidth,
          ].join(" ")}>
            <div className="flex min-h-[76px] items-center justify-between gap-3 border-b border-color_3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: "var(--dashboard-lab-accent)" }}>
                  <BrandIcon size={19} />
                </span>
                {(!collapsed || !enabled.collapsibleSidebar) && (
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{brandName}</p>
                    {brandSubtitle && <p className="truncate text-[11px] text-color_5">{brandSubtitle}</p>}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-color_5 hover:bg-color_3 lg:hidden">
                <X size={17} />
              </button>
            </div>

            {enabled.sidebarTop && sidebarTop && <div className="border-b border-color_3 p-3">{sidebarTop}</div>}

            {hasNavigation && (
              <nav aria-label={brandName + " navigation"} className="min-h-0 flex-1 space-y-6 overflow-y-auto p-3">
                {visibleGroups.map((group, index) => (
                  <div key={group.label || index}>
                    {group.label && (!collapsed || !enabled.collapsibleSidebar) && (
                      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5">{group.label}</p>
                    )}
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon ?? LayoutDashboard;
                        const [itemPath, itemQuery = ""] = item.href.split("?");
                        const itemTab = new URLSearchParams(itemQuery).get(tabParam);
                        const selected = pathname === itemPath && (itemTab ? activeTab === itemTab : true);
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            title={collapsed ? item.label : undefined}
                            aria-current={selected ? "page" : undefined}
                            onClick={() => setMobileOpen(false)}
                            className={"flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition " + (selected ? "text-white shadow-sm" : "text-color_5 hover:bg-color_3 hover:text-color_4")}
                            style={selected ? { backgroundColor: "var(--dashboard-lab-accent)" } : undefined}
                          >
                            <Icon size={17} className="shrink-0" />
                            {(!collapsed || !enabled.collapsibleSidebar) && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                            {(!collapsed || !enabled.collapsibleSidebar) && item.badge}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            )}

            {enabled.sidebarFooter && sidebarFooter && <div className="border-t border-color_3 p-3">{sidebarFooter}</div>}

            {enabled.collapsibleSidebar && (
              <button type="button" onClick={() => setCollapsed((value) => !value)} className="hidden items-center justify-center border-t border-color_3 p-3 text-color_5 hover:bg-color_3 lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
                {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              </button>
            )}
          </aside>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {enabled.header && (
            <header data-component="DashboardLabHeader" data-source="src/MainApp/shared/components/dashboard-lab/DashboardLabShell.tsx" className="z-20 shrink-0 border-b border-color_3 bg-color_1/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  {showSidebar && enabled.mobileDrawer && (
                    <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="mt-1 rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_2 lg:hidden">
                      <Menu size={17} />
                    </button>
                  )}
                  <div className="min-w-0">
                    {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--dashboard-lab-accent)" }}>{eyebrow}</p>}
                    {title && <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>}
                    {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{description}</p>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {enabled.search && searchSlot}
                  {enabled.headerActions && headerActions}
                </div>
              </div>
              {enabled.breadcrumbs && breadcrumbs && <div className="mt-3">{breadcrumbs}</div>}
            </header>
          )}

          {enabled.banner && bannerSlot && <div className="shrink-0 px-4 pt-4 sm:px-6 lg:px-8">{bannerSlot}</div>}

          {enabled.subTabs && subTabs.length > 0 && (
            <nav aria-label="Workspace sections" className="sticky top-0 z-10 flex shrink-0 gap-1 overflow-x-auto border-b border-color_3 bg-color_1 px-4 pt-2 sm:px-6 lg:px-8">
              {subTabs.map((tab) => {
                const selected = activeSubTab ? activeSubTab === tab.value : tab.value === subTabs[0]?.value;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    aria-current={selected ? "page" : undefined}
                    className={"shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition " + (selected ? "text-color_4" : "border-transparent text-color_5 hover:text-color_4")}
                    style={selected ? { borderBottomColor: "var(--dashboard-lab-accent)" } : undefined}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex min-h-0 flex-1 overflow-hidden">
            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
              {children}
            </main>
            {showRightDrawer && <aside className="hidden w-[min(28vw,340px)] shrink-0 overflow-y-auto border-l border-color_3 bg-color_2/50 p-5 xl:block">{rightDrawerSlot}</aside>}
          </div>

          {enabled.footer && footerSlot && <footer className="shrink-0 border-t border-color_3 bg-color_2/60 px-4 py-3 text-xs text-color_5 sm:px-6 lg:px-8">{footerSlot}</footer>}
        </div>
      </div>
    </div>
  );
}

/** Stable MainApp name for new mini-apps. DashboardLabShell remains as a backwards-compatible alias. */
export const DashboardWorkspaceShell = DashboardLabShell;
export type DashboardWorkspaceShellProps = DashboardLabShellProps;
