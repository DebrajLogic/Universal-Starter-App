"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { EnabledFeatures, NavigationGroup, NavigationItem } from "./types";

// ============================================================================
// SIDEBAR
// Shows the brand, navigation links, and any extra content placed around them.
// ============================================================================
export type SidebarProps = {
  brandName: string;
  brandSubtitle?: string;
  brandIcon: LucideIcon;
  groups: NavigationGroup[];
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  canAccessItem?: (item: NavigationItem) => boolean;
  top?: ReactNode;
  content?: ReactNode;
  status?: ReactNode;
  footer?: ReactNode;
  developerToolsSlot?: ReactNode;
  features: EnabledFeatures;
  mobileDrawer: boolean;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
};

export function Sidebar({
  brandName, brandSubtitle, brandIcon: BrandIcon, groups, activeItemId, onNavigate,
  canAccessItem, top, content, status, footer, developerToolsSlot, features, mobileDrawer, mobileOpen,
  onMobileOpenChange, collapsed, onCollapsedChange,
}: SidebarProps) {
  const pathname = usePathname();
  const visibleGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.visible !== false &&
      (!item.requiredRole || (canAccessItem?.(item) ?? false))
    ),
  })).filter((group) => group.items.length > 0);

  const sidebarClass = mobileDrawer
    ? "fixed inset-y-0 left-0 z-50 h-dvh w-[min(84vw,18rem)] max-h-none overflow-y-auto border-r border-color_3 bg-color_2 p-4 shadow-2xl transition-transform duration-200 lg:relative lg:inset-auto lg:z-auto lg:h-auto lg:w-auto lg:max-h-none lg:translate-x-0 lg:shadow-none " + (mobileOpen ? "translate-x-0" : "-translate-x-full")
    : "max-h-[32vh] overflow-y-auto border-b border-color_3 bg-color_2/70 p-3 lg:max-h-none lg:min-h-0 lg:border-b-0 lg:border-r lg:p-4";

  return (
    <aside data-component-id="SA-SIDEBAR" data-inspector-name="Dashboard Sidebar" data-source="src/MainApp/shared/components/dashboard/Sidebar.tsx" className={sidebarClass + (features.collapsibleSidebar && collapsed ? " lg:w-[76px]" : "")}>
      <div className="flex items-center justify-between gap-2 px-2 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-color_6 text-white" style={features.brandAccent ? { backgroundColor: "var(--dashboard-shell-accent, var(--color-color_6))" } : undefined}><BrandIcon size={19} /></span>
          {(!collapsed || !features.collapsibleSidebar) && <div className="min-w-0">
            <p className="truncate text-sm font-bold">{brandName}</p>
            {brandSubtitle && <p className="text-[11px] text-color_5">{brandSubtitle}</p>}
          </div>}
        </div>
        {mobileDrawer && <button type="button" onClick={() => onMobileOpenChange(false)} aria-label="Close navigation" className="rounded-lg p-2 text-color_5 hover:bg-color_3 lg:hidden"><X size={18}/></button>}
      </div>

      {features.sidebarTop && top && <div className="px-2 pb-3">{top}</div>}
      {features.sidebarSlot && content && <div className="px-2 pb-3">{content}</div>}

      {features.navigation && (
        <nav aria-label={brandName + " dashboard navigation"} className={"mt-3 " + (mobileDrawer ? "space-y-5" : "flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible")}>
          {visibleGroups.map((group) => (
            <div key={group.label} className={mobileDrawer ? "" : "shrink-0 lg:shrink"}>
              {group.label && (!collapsed || !features.collapsibleSidebar) && <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5 lg:block">{group.label}</p>}
              <div className={mobileDrawer ? "space-y-1" : "flex gap-1 lg:block lg:space-y-1"}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const selected = activeItemId !== undefined
                    ? activeItemId === item.id
                    : !!item.href && (pathname === item.href || (item.href !== "/" && !!pathname?.startsWith(item.href + "/")));
                  const className = "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full " +
                    (selected ? "bg-color_6 text-white shadow-sm" : "text-color_5 hover:bg-color_3 hover:text-color_4");
                  const linkContent = <>{Icon && <Icon size={16}/>}<span>{(!collapsed || !features.collapsibleSidebar) && item.label}</span>{item.badge && <span className="ml-auto">{item.badge}</span>}</>;
                  const closeMobile = () => onMobileOpenChange(false);
                  if (item.href) return <Link key={item.id} href={item.href} title={collapsed ? item.label : undefined} aria-current={selected ? "page" : undefined} onClick={closeMobile} className={className}>{linkContent}</Link>;
                  return <button key={item.id} type="button" title={collapsed ? item.label : undefined} onClick={() => { onNavigate?.(item.id); closeMobile(); }} aria-current={selected ? "page" : undefined} className={className}>{linkContent}</button>;
                })}
              </div>
              {group.label.toLowerCase() === "developer" && developerToolsSlot}
            </div>
          ))}
          {developerToolsSlot && !visibleGroups.some((group) => group.label.toLowerCase() === "developer") && (
            <div>
              <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5 lg:block">Developer</p>
              {developerToolsSlot}
            </div>
          )}
        </nav>
      )}

      {features.sidebarStatus && status && <div className="mt-5 hidden rounded-xl border border-color_3 bg-color_1 p-3 lg:block">{status}</div>}
      {features.sidebarFooter && footer && <div className="mt-4 border-t border-color_3 pt-3">{footer}</div>}
      {features.collapsibleSidebar && <button type="button" onClick={() => onCollapsedChange(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="mt-3 hidden w-full items-center justify-center border-t border-color_3 p-3 text-color_5 hover:bg-color_3 lg:flex">{collapsed ? <ChevronRight size={17}/> : <ChevronLeft size={17}/>}</button>}
    </aside>
  );
}
