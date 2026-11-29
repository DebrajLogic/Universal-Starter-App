"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type DashboardNavigationItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  href?: string;
  badge?: ReactNode;
};

export type DashboardNavigationGroup = {
  label: string;
  items: DashboardNavigationItem[];
};

type DashboardShellProps = {
  brandName: string;
  brandSubtitle?: string;
  brandIcon?: LucideIcon;
  eyebrow?: string;
  title: string;
  description?: string;
  roleLabel?: string;
  navGroups: DashboardNavigationGroup[];
  activeItemId: string;
  onNavigate?: (id: string) => void;
  sidebarTop?: ReactNode;
  sidebarStatus?: ReactNode;
  sidebarFooter?: ReactNode;
  children: ReactNode;
  wrapperClassName?: string;
};

export function DashboardShell({
  brandName,
  brandSubtitle,
  brandIcon: BrandIcon = LayoutDashboard,
  eyebrow,
  title,
  description,
  roleLabel,
  navGroups,
  activeItemId,
  onNavigate,
  sidebarTop,
  sidebarStatus,
  sidebarFooter,
  children,
  wrapperClassName = "mt-7",
}: DashboardShellProps) {
  return (
    <section className={wrapperClassName + " h-[calc(100dvh-11rem)] min-h-[420px] overflow-hidden rounded-2xl border border-color_3 bg-color_1 shadow-sm"}>
      <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="max-h-[32vh] overflow-y-auto border-b border-color_3 bg-color_2/70 p-3 lg:max-h-none lg:min-h-0 lg:border-b-0 lg:border-r lg:p-4">
          <div className="flex items-center gap-3 px-2 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6 text-white">
              <BrandIcon size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{brandName}</p>
              {brandSubtitle && <p className="text-[11px] text-color_5">{brandSubtitle}</p>}
            </div>
          </div>

          {sidebarTop && <div className="px-2 pb-3">{sidebarTop}</div>}

          <nav aria-label={brandName + " dashboard navigation"} className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible">
            {navGroups.map((group) => (
              <div key={group.label} className="shrink-0 lg:shrink">
                {group.label && <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5 lg:block">{group.label}</p>}
                <div className="flex gap-1 lg:block lg:space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const selected = activeItemId === item.id;
                    const className = "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full " +
                      (selected ? "bg-color_6 text-white shadow-sm" : "text-color_5 hover:bg-color_3 hover:text-color_4");
                    const content = (
                      <>
                        {Icon && <Icon size={16} />}
                        <span>{item.label}</span>
                        {item.badge && <span className="ml-auto">{item.badge}</span>}
                      </>
                    );

                    if (item.href) {
                      return <Link key={item.id} href={item.href} aria-current={selected ? "page" : undefined} className={className}>{content}</Link>;
                    }

                    return (
                      <button key={item.id} type="button" onClick={() => onNavigate?.(item.id)}
                        aria-current={selected ? "page" : undefined} className={className}>
                        {content}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {sidebarStatus && <div className="mt-5 hidden rounded-xl border border-color_3 bg-color_1 p-3 lg:block">{sidebarStatus}</div>}
          {sidebarFooter && <div className="mt-4 border-t border-color_3 pt-3">{sidebarFooter}</div>}
        </aside>

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden p-0">
          <header className="mb-0 flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-color_3 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
            <div>
              {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">{eyebrow}</p>}
              <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
              {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{description}</p>}
            </div>
            {roleLabel && <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1.5 text-[11px] font-medium text-color_5">{roleLabel}</span>}
          </header>
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </section>
  );
}
