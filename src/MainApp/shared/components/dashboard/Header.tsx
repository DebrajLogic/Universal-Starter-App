"use client";

// ============================================================================
// HEADER
// Shows the page title, description, breadcrumbs, search, and action slots.
// ============================================================================
import { Menu } from "lucide-react";
import type { ReactNode } from "react";

export type HeaderProps = {
  title?: string;
  description?: string;
  eyebrow?: string;
  breadcrumbs?: ReactNode;
  searchSlot?: ReactNode;
  actions?: ReactNode;
  showMenu?: boolean;
  onOpenMenu?: () => void;
};

export function Header({ title, description, eyebrow, breadcrumbs, searchSlot, actions, showMenu, onOpenMenu }: HeaderProps) {
  return (
    <header data-component-id="SA-HEADER" className="z-20 shrink-0 border-b border-color_3 bg-color_1/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {showMenu && <button type="button" onClick={onOpenMenu} aria-label="Open navigation" className="mt-1 rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_2 lg:hidden"><Menu size={17} /></button>}
          <div className="min-w-0">
            {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--dashboard-accent)" }}>{eyebrow}</p>}
            {title && <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>}
            {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{description}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">{searchSlot}{actions}</div>
      </div>
      {breadcrumbs && <div className="mt-3">{breadcrumbs}</div>}
    </header>
  );
}
