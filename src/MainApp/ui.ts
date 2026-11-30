/**
 * Client-safe dashboard UI exports.
 * Keep server-only adapters, database code, and auth actions out of this barrel.
 */
export {
  DashboardShell,
  DashboardSidebar,
  DashboardMobileDrawer,
  DashboardHeader,
  DashboardMainContentViewport,
  DashboardSubTabs,
  DashboardBannerSlot,
  DashboardRightDrawer,
  DashboardFooter,
  type DashboardNavigationItem,
  type DashboardNavigationGroup,
  type DashboardShellFeatures,
  type DashboardShellSubTab,
} from "./shared/components/DashboardShell";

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
