import { ManagerView } from "../../ManagerView";

// =============================================================================
// SECTION: TABS (List the pages in Mini-App Manager)
// =============================================================================

export const MINI_APP_TABS = [
  { id: "apps-installed", label: "Installed Apps", value: "installed" },
  { id: "apps-registry", label: "App Registry", value: "registry" },
  { id: "apps-activity", label: "Activity", value: "activity" },
];

// =============================================================================
// SECTION: SAMPLE CONTENT (Provide the details for each tab)
// =============================================================================

const CONTENT = {
  installed: {
    title: "Installed mini-apps",
    description: "Sample mini-apps available on this platform.",
    stats: [
      {
        label: "Installed",
        value: "6",
        detail: "Sample total",
      },
      {
        label: "Active",
        value: "5",
        detail: "Sample active apps",
      },
      {
        label: "Paused",
        value: "1",
        detail: "Sample paused app",
      },
    ],
    rows: [
      {
        label: "Ecommerce",
        value: "Active",
        status: "healthy" as const,
      },
      {
        label: "Content Library",
        value: "Active",
        status: "healthy" as const,
      },
      {
        label: "Blog",
        value: "Paused",
        status: "warning" as const,
      },
    ],
  },
  registry: {
    title: "Mini-app registry",
    description: "A placeholder for the platform app catalogue.",
    stats: [
      {
        label: "Available",
        value: "9",
        detail: "Sample catalogue",
      },
      {
        label: "Installed",
        value: "6",
        detail: "Sample total",
      },
    ],
    rows: [
      { label: "Ecommerce", value: "Installed" },
      { label: "Content Library", value: "Installed" },
      { label: "Booking", value: "Available" },
    ],
  },
  activity: {
    title: "Mini-app activity",
    description: "Recent sample events from mini-apps.",
    stats: [
      {
        label: "Events today",
        value: "248",
        detail: "Sample count",
      },
      {
        label: "Errors",
        value: "2",
        detail: "Sample count",
      },
    ],
    rows: [
      {
        label: "Ecommerce",
        value: "Healthy",
        status: "healthy" as const,
      },
      {
        label: "Content Library",
        value: "Healthy",
        status: "healthy" as const,
      },
      {
        label: "Blog",
        value: "Needs review",
        status: "warning" as const,
      },
    ],
  },
};

type Props = { activeTab: string };

// =============================================================================
// SECTION: MAIN COMPONENT (Show the selected mini-app page)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-MINI-APP-MANAGER-VIEW
 * Keep this label in sync with the component's purpose.
 */
export function MiniAppManager({ activeTab }: Props) {
  // Use the installed apps page when the requested tab is not in this list.
  const content =
    CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.installed;

  return <ManagerView {...content} />;
}
