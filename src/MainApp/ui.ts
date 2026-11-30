/**
 * Client-safe dashboard UI exports.
 * The canonical Dashboard is the new workspace shell.
 * Legacy MainApp dashboard parts remain available from dashboard_old temporarily.
 */

// ============================================================================
// NEW SHARED DASHBOARD
// Mini-apps should use Dashboard and the short component names.
// ============================================================================
export {
  Dashboard,
  DashboardShell as WorkspaceDashboardShell,
  DashboardPlayground,
  type DashboardShellProps as WorkspaceDashboardProps,
  type DashboardFeatures,
  type NavigationItem,
  type NavigationGroup,
  type SubTab,
} from "./shared/components/dashboard";
export type { DashboardLabData, DashboardLabOrderStatus } from "./shared/components/dashboard";

// ============================================================================
// LEGACY MAINAPP DASHBOARD
// TODO: Replace this implementation with the new Dashboard, then delete
// dashboard_old and these compatibility exports.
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
  Shell as DashboardShell,
  Sidebar as DashboardSidebar,
  MobileDrawer as DashboardMobileDrawer,
  Header as DashboardHeader,
  MainContent as DashboardMainContentViewport,
  SubTabs as DashboardSubTabs,
  Banner as DashboardBannerSlot,
  RightDrawer as DashboardRightDrawer,
  Footer as DashboardFooter,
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
} from "./shared/components/dashboard_old";

export { DashboardStatCard } from "./shared/components/DashboardStatCard";
export { DashboardCategoryTabs, type DashboardCategoryTab } from "./shared/components/DashboardCategoryTabs";
export { ComponentInspector } from "./shared/components/ComponentInspector";
