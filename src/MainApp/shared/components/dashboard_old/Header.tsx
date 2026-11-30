"use client";

import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import type { EnabledFeatures } from "./types";

// ============================================================================
// HEADER
// Shows the page title and the actions that belong in the top-right corner.
// ============================================================================
export type HeaderProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  roleLabel?: string;
  features: EnabledFeatures;
  profile?: ReactNode;
  actions?: ReactNode;
  search?: ReactNode;
  mobileDrawer: boolean;
  onMobileOpen: () => void;
};

export function Header({
  eyebrow, title, description, roleLabel, features, profile, actions, search,
  mobileDrawer, onMobileOpen,
}: HeaderProps) {
  return (
    <header data-component-id="SA-HEADER" data-inspector-name="Dashboard Header" data-component="Header" data-source="src/MainApp/shared/components/dashboard/Header.tsx" className="mb-0 flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-color_3 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
      <div className="flex min-w-0 items-start gap-3">
        {mobileDrawer && <button type="button" onClick={onMobileOpen} aria-label="Open dashboard navigation" className="mt-1 rounded-lg border border-color_3 p-2 text-color_5 lg:hidden"><Menu size={18}/></button>}
        <div>
          {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">{eyebrow}</p>}
          {title && <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>}
          {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{description}</p>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {features.roleBadge && roleLabel && <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1.5 text-[11px] font-medium text-color_5">{roleLabel}</span>}
        {features.profileSlot && profile}
        {features.searchSlot && search}
        {features.headerActions && actions}
      </div>
    </header>
  );
}
