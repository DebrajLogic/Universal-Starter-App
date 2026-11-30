// ============================================================================
// DASHBOARD PUBLIC API
// Import the complete shell as Dashboard, or use the smaller building blocks.
// Component names stay short: Sidebar, Header, MainContent, SubTabs, etc.
// ============================================================================
export { DashboardShell, Dashboard, type DashboardShellProps } from "./DashboardShell";
export { DashboardPlayground, type DashboardPlaygroundProps } from "./DashboardPlayground";
export { SubTabs, type SubTabsProps } from "./SubTabs";
export {
  type DashboardFeatures,
  type NavigationItem,
  type NavigationGroup,
  type SubTab,
} from "./DashboardShell";
export type { DashboardLabData, DashboardLabOrderStatus } from "./DashboardTypes";
