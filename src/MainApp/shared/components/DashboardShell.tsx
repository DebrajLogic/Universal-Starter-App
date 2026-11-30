// ============================================================================
// LEGACY DASHBOARD COMPATIBILITY
// TODO: Replace its consumers with the new Dashboard from "./dashboard",
// then remove this compatibility file and the dashboard_old folder.
// ============================================================================
export {
  Shell,
  Shell as DashboardShell,
  Sidebar,
  Sidebar as DashboardSidebar,
  Header,
  Header as DashboardHeader,
  MainContent,
  MainContent as DashboardMainContentViewport,
  SubTabs,
  SubTabs as DashboardSubTabs,
  MobileDrawer,
  MobileDrawer as DashboardMobileDrawer,
  Banner,
  Banner as DashboardBannerSlot,
  RightDrawer,
  RightDrawer as DashboardRightDrawer,
  Footer,
  Footer as DashboardFooter,
} from "./dashboard_old";
export type {
  NavigationItem as DashboardNavigationItem,
  NavigationGroup as DashboardNavigationGroup,
  Features as DashboardShellFeatures,
  SubTab as DashboardShellSubTab,
  ShellProps as DashboardShellProps,
} from "./dashboard_old";
