/**
 * Client-safe dashboard UI exports.
 * Keep server-only adapters, database code, and auth actions out of this barrel.
 */

// ============================================================================
// DASHBOARD BUILDING BLOCKS
// Use the short names inside the dashboard folder. The old names remain
// available here so existing pages do not break while imports are updated.
// ============================================================================
export {
  Shell,
  Sidebar,
  Header,
  MainContent,
  SubTabs,
  MobileDrawer,
  Banner,
  RightDrawer,
  Footer,
  DashboardShell,
  DashboardSidebar,
  DashboardMobileDrawer,
  DashboardHeader,
  DashboardMainContentViewport,
  DashboardSubTabs,
  DashboardBannerSlot,
  DashboardRightDrawer,
  DashboardFooter,
  type ShellProps,
  type SidebarProps,
  type HeaderProps,
  type MainContentProps,
  type SubTabsProps,
  type MobileDrawerProps,
  type BannerProps,
  type RightDrawerProps,
  type FooterProps,
  type NavigationItem as DashboardNavigationItem,
  type NavigationGroup as DashboardNavigationGroup,
  type Features as DashboardShellFeatures,
  type SubTab as DashboardShellSubTab,
} from "./shared/components/dashboard";

export { DashboardStatCard } from "./shared/components/DashboardStatCard";
export { DashboardCategoryTabs, type DashboardCategoryTab } from "./shared/components/DashboardCategoryTabs";

/** Shared workspace shell for new mini-apps. Safe to use without importing mini-app code. */
export {
  DashboardLabShell,
  DashboardWorkspaceShell,
  type DashboardWorkspaceShellProps,
  type DashboardLabShellProps,
  type DashboardLabFeatures,
  type DashboardLabNavItem,
  type DashboardLabNavGroup,
  type DashboardLabSubTab,
} from "./shared/components/dashboard-lab/DashboardLabShell";
export type { DashboardLabData, DashboardLabOrderStatus } from "./shared/components/dashboard-lab/DashboardLabTypes";

/** Optional super-admin visual inspection overlay. */
export { ComponentInspector } from "./shared/components/ComponentInspector";
