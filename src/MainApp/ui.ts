/**
 * Client-safe dashboard UI exports.
 * The canonical Dashboard is the new workspace shell.
 * Legacy component names now point to the new shared dashboard.
 */

// ============================================================================
// NEW SHARED DASHBOARD
// Mini-apps use the short names exported by the dashboard folder.
// ============================================================================
export {
  Dashboard,
  Shell as WorkspaceShell,
  Playground,
  Sidebar as WorkspaceSidebar,
  Header as WorkspaceHeader,
  MainContent as WorkspaceMainContent,
  SubTabs as WorkspaceSubTabs,
  RightDrawer as WorkspaceRightDrawer,
  Footer as WorkspaceFooter,
  MobileDrawer as WorkspaceMobileDrawer,
  Banner as WorkspaceBanner,
  type ShellProps as WorkspaceProps,
  type DashboardFeatures,
  type NavigationItem,
  type NavigationGroup,
  type SubTab,
} from "./shared/components/dashboard";
export type { DashboardLabData, DashboardLabOrderStatus, DashboardData, DashboardOrderStatus } from "./shared/components/dashboard";

// ============================================================================
// COMPATIBILITY NAMES — all point to the new shared dashboard.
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
  Shell as DashboardWorkspaceShell,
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
  type DashboardFeatures as DashboardShellFeatures,
  type SubTab as DashboardShellSubTab,
} from "./shared/components/dashboard";

export { DashboardStatCard } from "./shared/components/DashboardStatCard";
export { DashboardCategoryTabs, type DashboardCategoryTab } from "./shared/components/DashboardCategoryTabs";
export { ComponentInspector } from "./shared/components/ComponentInspector";

// Shared Super Admin tools available to MainApp and mini-app dashboards.
export { DeveloperShell } from "./shared/components/DeveloperShell";
export { ShellFeaturesPanel, type ShellFeatureKey, type ShellFeatures } from "./shared/components/ShellFeaturesPanel";
export { MiniAppChromeProvider, useMiniAppChrome } from "./shared/components/MiniAppChromeProvider";
