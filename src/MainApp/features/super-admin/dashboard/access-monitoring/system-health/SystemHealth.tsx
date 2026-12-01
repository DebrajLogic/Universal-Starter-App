import { ManagerView } from "../../ManagerView";

// =============================================================================
// SECTION: TABS (List the pages in System Health)
// =============================================================================

export const SYSTEM_HEALTH_TABS = [
  { id: "health-overview", label: "Overview", value: "overview" },
  { id: "health-services", label: "Services", value: "services" },
  { id: "health-activity", label: "Activity", value: "activity" },
];

// =============================================================================
// SECTION: SAMPLE CONTENT (Provide the details for each tab)
// =============================================================================

const CONTENT = {
  overview: {
    title: "System health",
    description: "A sample snapshot of platform service health.",
    stats: [
      {
        label: "Overall status",
        value: "Healthy",
        detail: "Sample status",
      },
      {
        label: "Services online",
        value: "5 / 5",
        detail: "Sample count",
      },
      {
        label: "Warnings",
        value: "1",
        detail: "Sample count",
      },
    ],
    rows: [
      {
        label: "Web application",
        value: "Operational",
        status: "healthy" as const,
      },
      {
        label: "Database",
        value: "Operational",
        status: "healthy" as const,
      },
      {
        label: "Background jobs",
        value: "Review",
        status: "warning" as const,
      },
    ],
  },
  services: {
    title: "Platform services",
    description: "Example status for the main platform services.",
    stats: [
      {
        label: "Services",
        value: "5",
        detail: "Sample total",
      },
      {
        label: "Operational",
        value: "4",
        detail: "Sample count",
      },
    ],
    rows: [
      {
        label: "Web application",
        value: "Online",
        status: "healthy" as const,
      },
      {
        label: "Database",
        value: "Online",
        status: "healthy" as const,
      },
      {
        label: "Background jobs",
        value: "Delayed",
        status: "warning" as const,
      },
    ],
  },
  activity: {
    title: "System activity",
    description: "Recent sample system events.",
    stats: [
      {
        label: "Events today",
        value: "512",
        detail: "Sample count",
      },
      {
        label: "Warnings",
        value: "4",
        detail: "Sample count",
      },
    ],
    rows: [
      {
        label: "Scheduled backup",
        value: "Completed",
        status: "healthy" as const,
      },
      {
        label: "Worker queue",
        value: "Delayed",
        status: "warning" as const,
      },
      {
        label: "Health check",
        value: "Passed",
        status: "healthy" as const,
      },
    ],
  },
};

type Props = { activeTab: string };

// =============================================================================
// SECTION: MAIN COMPONENT (Show the selected health page)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-SYSTEM-HEALTH-VIEW
 * Keep this label in sync with the component's purpose.
 */
export function SystemHealth({ activeTab }: Props) {
  // Use the overview page when the requested tab is not in this list.
  const content =
    CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.overview;

  return <ManagerView {...content} />;
}
