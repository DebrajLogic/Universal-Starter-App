"use client";

import {
  useCallback,
  useState,
  type ReactNode,
} from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import {
  Activity,
  Blocks,
  Database,
  Fingerprint,
  LayoutDashboard,
  Users,
} from "lucide-react";
import {
  Shell as DashboardShell,
} from "@/MainApp/shared/components/dashboard";
import type {
  SubTab,
} from "@/MainApp/shared/components/dashboard";
import { Overview } from "./overview/Overview";
import {
  DatabaseManager,
  DATABASE_TABS,
} from "./infrastructure/database-manager/DatabaseManager";
import {
  AuthenticationManager,
  AUTHENTICATION_TABS,
} from "./infrastructure/authentication-manager/AuthenticationManager";
import {
  MiniAppManager,
  MINI_APP_TABS,
} from "./platform-management/mini-app-manager/MiniAppManager";
import {
  UsersRoles,
  USERS_ROLES_TABS,
} from "./access-monitoring/users-roles/UsersRoles";
import {
  SystemHealth,
  SYSTEM_HEALTH_TABS,
} from "./access-monitoring/system-health/SystemHealth";

// =============================================================================
// SECTION: NAVIGATION (List the main areas in the Super Admin dashboard)
// =============================================================================

const NAV_GROUPS = [
  {
    items: [
      {
        id: "overview",
        label: "Overview",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Infrastructure",
    items: [
      {
        id: "database",
        label: "Database Manager",
        icon: Database,
      },
      {
        id: "authentication",
        label: "Authentication Manager",
        icon: Fingerprint,
      },
    ],
  },
  {
    label: "Platform Management",
    items: [
      {
        id: "mini-apps",
        label: "Mini-app Manager",
        icon: Blocks,
      },
    ],
  },
  {
    label: "Access & Monitoring",
    items: [
      {
        id: "users",
        label: "Users & Roles",
        icon: Users,
      },
      {
        id: "system-health",
        label: "System Health",
        icon: Activity,
      },
    ],
  },
];

// =============================================================================
// SECTION: SECTION DETAILS (Set the title and tabs for each dashboard area)
// =============================================================================

const SECTION_DETAILS = {
  overview: {
    title: "Overview",
    description: "A quick view of your platform.",
    tabs: [],
  },
  database: {
    title: "Database Manager",
    description: "Platform database infrastructure.",
    tabs: DATABASE_TABS,
  },
  authentication: {
    title: "Authentication Manager",
    description: "Platform identity and authentication.",
    tabs: AUTHENTICATION_TABS,
  },
  "mini-apps": {
    title: "Mini-app Manager",
    description: "Mini-apps installed on this platform.",
    tabs: MINI_APP_TABS,
  },
  users: {
    title: "Users & Roles",
    description: "Platform users and access roles.",
    tabs: USERS_ROLES_TABS,
  },
  "system-health": {
    title: "System Health",
    description: "Platform services and health.",
    tabs: SYSTEM_HEALTH_TABS,
  },
} as const;

type Section = keyof typeof SECTION_DETAILS;

// =============================================================================
// SECTION: NAVIGATION HELPERS (Read and build dashboard links)
// =============================================================================

// Check whether the requested section is a known dashboard area.
function isSection(value: string | null): value is Section {
  return value !== null && value in SECTION_DETAILS;
}

// Return the first tab for a section, or an empty value when it has no tabs.
function getDefaultTab(section: Section) {
  return SECTION_DETAILS[section].tabs[0]?.value ?? "";
}

// Build the tab links for the section that is currently open.
function getSubTabs(
  section: Section,
  pathname: string
): SubTab[] {
  return SECTION_DETAILS[section].tabs.map((tab) => ({
    ...tab,
    href: `${pathname}?section=${section}&subtab=${tab.value}`,
  }));
}

// =============================================================================
// SECTION: MAIN COMPONENT (Show the selected Super Admin dashboard area)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-DASHBOARD
 * Keep this label in sync with the component's purpose.
 */
export function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Hold the migration monitor shown in the dashboard's side drawer.
  const [migrationMonitor, setMigrationMonitor] =
    useState<ReactNode | null>(null);

  // Save the latest migration monitor sent by the database manager.
  const handleMigrationMonitorChange = useCallback(
    (monitor: ReactNode | null) => {
      setMigrationMonitor(monitor);
    },
    []
  );

  // Read the requested section from the current page address.
  const requestedSection = searchParams.get("section");

  // Fall back to Overview when the address has an unknown section.
  const section: Section = isSection(requestedSection)
    ? requestedSection
    : "overview";

  // Read the requested tab from the current page address.
  const requestedTab = searchParams.get("subtab");

  // Keep the requested tab only when it belongs to this section.
  const activeTab = SECTION_DETAILS[section].tabs.some(
    (tab) => tab.value === requestedTab
  )
    ? requestedTab ?? getDefaultTab(section)
    : getDefaultTab(section);

  // Change the address when someone selects a dashboard section.
  function navigateToSection(id: string) {
    // Ignore section names that are not part of this dashboard.
    if (!isSection(id)) return;

    const tab = getDefaultTab(id);
    const query = new URLSearchParams();

    query.set("section", id);

    if (tab) query.set("subtab", tab);

    router.push(
      `${pathname}?${query.toString()}`,
      { scroll: false }
    );
  }

  // Show the page that matches the selected dashboard section.
  function renderSection() {
    switch (section) {
      case "database":
        return (
          <DatabaseManager
            activeTab={activeTab}
            onMigrationMonitorChange={
              handleMigrationMonitorChange
            }
          />
        );

      case "authentication":
        return <AuthenticationManager activeTab={activeTab} />;

      case "mini-apps":
        return <MiniAppManager activeTab={activeTab} />;

      case "users":
        return <UsersRoles activeTab={activeTab} />;

      case "system-health":
        return <SystemHealth activeTab={activeTab} />;

      case "overview":
      default:
        return <Overview />;
    }
  }

  const details = SECTION_DETAILS[section];

  return (
    <DashboardShell
      heightMode="parent"
      isSuperAdmin={false}
      wrapperClassName="mt-0"
      brandName="Super Admin"
      brandSubtitle="Platform control"
      brandIcon={LayoutDashboard}
      eyebrow="Super Admin"
      title={details.title}
      description={details.description}
      roleLabel="Super Admin"
      navGroups={NAV_GROUPS}
      tabParam="section"
      subTabParam="subtab"
      subTabs={getSubTabs(section, pathname)}
      rightDrawerSlot={
        section === "database" && activeTab === "migration" ? (
          <div className="flex min-w-0 flex-col">
            {migrationMonitor}
          </div>
        ) : undefined
      }
      activeItemId={section}
      onNavigate={navigateToSection}
      features={{
        search: false,
        rightDrawer: true,
        banner: false,
      }}
    >
      <div className="min-h-0 w-full flex-1">
        {renderSection()}
      </div>
    </DashboardShell>
  );
}
