"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type DashboardNavigationItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  href?: string;
  badge?: ReactNode;
  requiredRole?: string;
  visible?: boolean;
};

export type DashboardNavigationGroup = {
  label: string;
  items: DashboardNavigationItem[];
};

export type DashboardShellFeatures = {
  sidebar?: boolean;
  navigation?: boolean;
  header?: boolean;
  roleBadge?: boolean;
  sidebarTop?: boolean;
  sidebarSlot?: boolean;
  sidebarStatus?: boolean;
  sidebarFooter?: boolean;
  headerActions?: boolean;
  profileSlot?: boolean;
  statusSlot?: boolean;
  footerSlot?: boolean;
  mobileDrawer?: boolean;
};

type DashboardShellProps = {
  brandName?: string;
  brandSubtitle?: string;
  brandIcon?: LucideIcon;
  eyebrow?: string;
  title?: string;
  description?: string;
  roleLabel?: string;
  navGroups?: DashboardNavigationGroup[];
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  /** Optional client-side visibility check. Secure each destination on the server too. */
  canAccessNavigationItem?: (item: DashboardNavigationItem) => boolean;
  /** Optional slots. Omit a slot or turn its feature off when it is not needed. */
  sidebarTop?: ReactNode;
  sidebarSlot?: ReactNode;
  sidebarStatus?: ReactNode;
  sidebarFooter?: ReactNode;
  headerActions?: ReactNode;
  profileSlot?: ReactNode;
  statusSlot?: ReactNode;
  footerSlot?: ReactNode;
  features?: DashboardShellFeatures;
  children: ReactNode;
  wrapperClassName?: string;
  /** viewport keeps the legacy sizing; parent fills a height-constrained parent. */
  heightMode?: "viewport" | "parent";
};

const DEFAULT_FEATURES: Required<DashboardShellFeatures> = {
  sidebar: true,
  navigation: true,
  header: true,
  roleBadge: true,
  sidebarTop: true,
  sidebarSlot: true,
  sidebarStatus: true,
  sidebarFooter: true,
  headerActions: true,
  profileSlot: true,
  statusSlot: true,
  footerSlot: true,
  mobileDrawer: false,
};

/**
 * COMPONENT INSPECTOR: Keep the root data-inspector-name clear and specific.
 * Do not rename this React function to change the Inspector label.
 */
export function DashboardShell({
  brandName = "Workspace",
  brandSubtitle,
  brandIcon: BrandIcon = LayoutDashboard,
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
  footerSlot,
  features,
  children,
  wrapperClassName = "mt-7",
  heightMode = "viewport",
}: DashboardShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const enabled = { ...DEFAULT_FEATURES, ...features };
  const showMobileDrawer = enabled.mobileDrawer && enabled.sidebar && enabled.navigation && enabled.header;
  const showSidebar = enabled.sidebar;
  const visibleGroups = navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.visible !== false &&
      (!item.requiredRole || (canAccessNavigationItem?.(item) ?? false))
    ),
  })).filter((group) => group.items.length > 0);

  const sidebarClass = showMobileDrawer
    ? "fixed inset-y-0 left-0 z-50 h-dvh w-[min(84vw,18rem)] max-h-none overflow-y-auto border-r border-color_3 bg-color_2 p-4 shadow-2xl transition-transform duration-200 lg:relative lg:inset-auto lg:z-auto lg:h-auto lg:w-auto lg:max-h-none lg:translate-x-0 lg:shadow-none " + (mobileNavOpen ? "translate-x-0" : "-translate-x-full")
    : "max-h-[32vh] overflow-y-auto border-b border-color_3 bg-color_2/70 p-3 lg:max-h-none lg:min-h-0 lg:border-b-0 lg:border-r lg:p-4";

  return (
    <section data-inspector-name="Dashboard Shell" data-source="src/MainApp/shared/components/DashboardShell.tsx" className={wrapperClassName + " " + (heightMode === "parent" ? "h-full min-h-0" : "h-[calc(100dvh-11rem)] min-h-0") + " overflow-hidden rounded-2xl border border-color_3 bg-color_1 shadow-sm"}>
      {showMobileDrawer && mobileNavOpen && (
        <button type="button" aria-label="Close dashboard navigation" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
      )}
      <div className={"grid h-full min-h-0 " + (showSidebar ? (showMobileDrawer ? "grid-rows-1 lg:grid-rows-1 lg:grid-cols-[248px_minmax(0,1fr)]" : "grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1 lg:grid-cols-[248px_minmax(0,1fr)]") : "grid-rows-1 grid-cols-1")}>
        {showSidebar && (
          <aside className={sidebarClass}>
            <div className="flex items-center justify-between gap-2 px-2 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-color_6 text-white"><BrandIcon size={19} /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{brandName}</p>
                  {brandSubtitle && <p className="text-[11px] text-color_5">{brandSubtitle}</p>}
                </div>
              </div>
              {showMobileDrawer && <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-color_5 hover:bg-color_3 lg:hidden"><X size={18}/></button>}
            </div>

            {enabled.sidebarTop && sidebarTop && <div className="px-2 pb-3">{sidebarTop}</div>}
            {enabled.sidebarSlot && sidebarSlot && <div className="px-2 pb-3">{sidebarSlot}</div>}

            {enabled.navigation && (
              <nav aria-label={brandName + " dashboard navigation"} className={"mt-3 " + (showMobileDrawer ? "space-y-5" : "flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible")}>
                {visibleGroups.map((group) => (
                  <div key={group.label} className={showMobileDrawer ? "" : "shrink-0 lg:shrink"}>
                    {group.label && <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5 lg:block">{group.label}</p>}
                    <div className={showMobileDrawer ? "space-y-1" : "flex gap-1 lg:block lg:space-y-1"}>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const selected = activeItemId !== undefined
                          ? activeItemId === item.id
                          : !!item.href && (pathname === item.href || (item.href !== "/" && !!pathname?.startsWith(item.href + "/")));
                        const className = "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full " +
                          (selected ? "bg-color_6 text-white shadow-sm" : "text-color_5 hover:bg-color_3 hover:text-color_4");
                        const content = <>{Icon && <Icon size={16}/>}<span>{item.label}</span>{item.badge && <span className="ml-auto">{item.badge}</span>}</>;
                        const closeMobile = () => setMobileNavOpen(false);
                        if (item.href) return <Link key={item.id} href={item.href} aria-current={selected ? "page" : undefined} onClick={closeMobile} className={className}>{content}</Link>;
                        return <button key={item.id} type="button" onClick={() => { onNavigate?.(item.id); closeMobile(); }} aria-current={selected ? "page" : undefined} className={className}>{content}</button>;
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            )}

            {enabled.sidebarStatus && sidebarStatus && <div className="mt-5 hidden rounded-xl border border-color_3 bg-color_1 p-3 lg:block">{sidebarStatus}</div>}
            {enabled.sidebarFooter && sidebarFooter && <div className="mt-4 border-t border-color_3 pt-3">{sidebarFooter}</div>}
          </aside>
        )}

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          {enabled.header && (
            <header data-inspector-name="Dashboard Shell Header" data-component="DashboardShellHeader" data-source="src/MainApp/shared/components/DashboardShell.tsx" className="mb-0 flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-color_3 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
              <div className="flex min-w-0 items-start gap-3">
                {showMobileDrawer && <button type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open dashboard navigation" className="mt-1 rounded-lg border border-color_3 p-2 text-color_5 lg:hidden"><Menu size={18}/></button>}
                <div>
                  {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">{eyebrow}</p>}
                  {title && <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>}
                  {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{description}</p>}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                {enabled.roleBadge && roleLabel && <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1.5 text-[11px] font-medium text-color_5">{roleLabel}</span>}
                {enabled.profileSlot && profileSlot}
                {enabled.headerActions && headerActions}
              </div>
            </header>
          )}
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
            {children}
          </main>
          {enabled.statusSlot && statusSlot && <div className="shrink-0 border-t border-color_3 px-4 py-2 sm:px-6 lg:px-8">{statusSlot}</div>}
          {enabled.footerSlot && footerSlot && <div className="shrink-0 border-t border-color_3 px-4 py-3 sm:px-6 lg:px-8">{footerSlot}</div>}
        </div>
      </div>
    </section>
  );
}
