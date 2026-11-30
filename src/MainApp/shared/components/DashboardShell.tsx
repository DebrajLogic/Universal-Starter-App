// ============================================================================
// DASHBOARD COMPATIBILITY
// Older import paths now resolve to the canonical shared dashboard.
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
} from "./dashboard";
export type {
  NavigationItem as DashboardNavigationItem,
  NavigationGroup as DashboardNavigationGroup,
  DashboardFeatures as DashboardShellFeatures,
  SubTab as DashboardShellSubTab,
  ShellProps as DashboardShellProps,
} from "./dashboard";
