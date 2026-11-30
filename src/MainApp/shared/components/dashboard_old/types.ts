"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// ============================================================================
// DASHBOARD NAVIGATION
// The shape of the links shown in the left side of a dashboard.
// ============================================================================
export type NavigationItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  href?: string;
  badge?: ReactNode;
  requiredRole?: string;
  visible?: boolean;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

export type SubTab = {
  id: string;
  label: string;
  href: string;
  active?: boolean;
};

// ============================================================================
// DASHBOARD FEATURES
// Turn each part of the dashboard on or off without changing its content.
// ============================================================================
export type Features = {
  sidebar?: boolean;
  navigation?: boolean;
  header?: boolean;
  subTabs?: boolean;
  rightDrawer?: boolean;
  footer?: boolean;
  footerSlot?: boolean;
  mobileDrawer?: boolean;
  collapsibleSidebar?: boolean;
  searchSlot?: boolean;
  headerActions?: boolean;
  sidebarTop?: boolean;
  sidebarFooter?: boolean;
  bannerSlot?: boolean;
  brandAccent?: boolean;
  hideBannerSlot?: boolean;
  roleBadge?: boolean;
  sidebarSlot?: boolean;
  sidebarStatus?: boolean;
  profileSlot?: boolean;
  statusSlot?: boolean;
};

export type EnabledFeatures = Required<Features>;

// ============================================================================
// SHELL PROPS
// These are the settings and content that connect the smaller dashboard parts.
// ============================================================================
export type ShellProps = {
  brandName?: string;
  brandSubtitle?: string;
  brandIcon?: LucideIcon;
  brandAccent?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  roleLabel?: string;
  navGroups?: NavigationGroup[];
  activeItemId?: string;
  onNavigate?: (id: string) => void;
  /** Optional client-side visibility check. Secure each destination on the server too. */
  canAccessNavigationItem?: (item: NavigationItem) => boolean;
  sidebarTop?: ReactNode;
  sidebarSlot?: ReactNode;
  sidebarStatus?: ReactNode;
  sidebarFooter?: ReactNode;
  headerActions?: ReactNode;
  profileSlot?: ReactNode;
  statusSlot?: ReactNode;
  searchSlot?: ReactNode;
  subTabs?: SubTab[];
  bannerSlot?: ReactNode;
  rightDrawerSlot?: ReactNode;
  footerSlot?: ReactNode;
  features?: Features;
  children: ReactNode;
  wrapperClassName?: string;
  /** viewport keeps the legacy sizing; parent fills a height-constrained parent. */
  heightMode?: "viewport" | "parent";
  /** Set from a server-checked session when the page already knows the role. */
  isSuperAdmin?: boolean;
};
