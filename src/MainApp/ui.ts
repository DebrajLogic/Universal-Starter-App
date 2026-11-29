/**
 * Client-safe dashboard UI exports.
 * Keep server-only adapters, database code, and auth actions out of this barrel.
 */
export {
  DashboardShell,
  type DashboardNavigationItem,
  type DashboardNavigationGroup,
  type DashboardShellFeatures,
} from "./shared/components/DashboardShell";

export { DashboardStatCard } from "./shared/components/DashboardStatCard";
export { DashboardCategoryTabs, type DashboardCategoryTab } from "./shared/components/DashboardCategoryTabs";


/** Experimental workspace shell. Safe to adopt without importing mini-app code. */
export {
  DashboardLabShell,
  type DashboardLabShellProps,
  type DashboardLabFeatures,
  type DashboardLabNavItem,
  type DashboardLabNavGroup,
  type DashboardLabSubTab,
} from "./shared/components/dashboard-lab/DashboardLabShell";
export type { DashboardLabData, DashboardLabOrderStatus } from "./shared/components/dashboard-lab/DashboardLabTypes";
