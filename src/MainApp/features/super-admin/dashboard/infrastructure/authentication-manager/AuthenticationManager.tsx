import { ManagerView } from "../../ManagerView";

// =============================================================================
// SECTION: TABS (List the pages in Authentication Manager)
// =============================================================================

export const AUTHENTICATION_TABS = [
  { id: "auth-overview", label: "Overview", value: "overview" },
  { id: "auth-providers", label: "Providers", value: "providers" },
  { id: "auth-sessions", label: "Sessions", value: "sessions" },
  { id: "auth-security", label: "Security", value: "security" },
];

// =============================================================================
// SECTION: SAMPLE CONTENT (Provide the details for each tab)
// =============================================================================

const CONTENT = {
  overview: {
    title: "Authentication overview",
    description: "A sample view of platform sign-in activity.",
    stats: [
      {
        label: "Sign-ins today",
        value: "86",
        detail: "Sample count",
      },
      {
        label: "Active sessions",
        value: "42",
        detail: "Sample count",
      },
      {
        label: "Providers",
        value: "2",
        detail: "Local and OAuth",
      },
    ],
    rows: [
      {
        label: "Local authentication",
        value: "Enabled",
        status: "healthy" as const,
      },
      {
        label: "OAuth sign-in",
        value: "Enabled",
        status: "healthy" as const,
      },
    ],
  },
  providers: {
    title: "Authentication providers",
    description: "Sample identity providers connected to the platform.",
    stats: [
      {
        label: "Configured",
        value: "2",
        detail: "Sample providers",
      },
      {
        label: "Available",
        value: "2",
        detail: "Sample status",
      },
    ],
    rows: [
      {
        label: "Local session",
        value: "Active",
        status: "healthy" as const,
      },
      {
        label: "OAuth",
        value: "Configured",
        status: "healthy" as const,
      },
    ],
  },
  sessions: {
    title: "Active sessions",
    description: "Example session counts and activity.",
    stats: [
      {
        label: "Active",
        value: "42",
        detail: "Sample sessions",
      },
      {
        label: "Expired today",
        value: "13",
        detail: "Sample count",
      },
    ],
    rows: [
      { label: "Admin sessions", value: "8 active" },
      { label: "User sessions", value: "34 active" },
    ],
  },
  security: {
    title: "Authentication security",
    description: "Placeholder checks for account and sign-in safety.",
    stats: [
      {
        label: "Failed sign-ins",
        value: "3",
        detail: "Sample count today",
      },
      {
        label: "Blocked attempts",
        value: "2",
        detail: "Sample count today",
      },
    ],
    rows: [
      {
        label: "Session checks",
        value: "Enabled",
        status: "healthy" as const,
      },
      {
        label: "Rate limiting",
        value: "Review needed",
        status: "warning" as const,
      },
    ],
  },
};

type Props = { activeTab: string };

// =============================================================================
// SECTION: MAIN COMPONENT (Show the selected authentication page)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-AUTHENTICATION-VIEW
 * Keep this label in sync with the component's purpose.
 */
export function AuthenticationManager({ activeTab }: Props) {
  // Use the overview page when the requested tab is not in this list.
  const content =
    CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.overview;

  return <ManagerView {...content} />;
}
