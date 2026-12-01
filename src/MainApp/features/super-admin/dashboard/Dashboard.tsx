"use client";

import { useCallback, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Blocks,
  Database,
  Fingerprint,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";
import type { SubTab } from "@/MainApp/shared/components/dashboard";
import { Overview } from "./overview/Overview";
import { DatabaseManager, DATABASE_TABS } from "./infrastructure/database-manager/DatabaseManager";
import { AuthenticationManager, AUTHENTICATION_TABS } from "./infrastructure/authentication-manager/AuthenticationManager";
import { MiniAppManager, MINI_APP_TABS } from "./platform-management/mini-app-manager/MiniAppManager";
import { UsersRoles, USERS_ROLES_TABS } from "./access-monitoring/users-roles/UsersRoles";
import { SystemHealth, SYSTEM_HEALTH_TABS } from "./access-monitoring/system-health/SystemHealth";

const NAV_GROUPS = [
  {
    items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Infrastructure",
    items: [
      { id: "database", label: "Database Manager", icon: Database },
      { id: "authentication", label: "Authentication Manager", icon: Fingerprint },
    ],
  },
  {
    label: "Platform Management",
    items: [{ id: "mini-apps", label: "Mini-app Manager", icon: Blocks }],
  },
  {
    label: "Access & Monitoring",
    items: [
      { id: "users", label: "Users & Roles", icon: Users },
      { id: "system-health", label: "System Health", icon: Activity },
    ],
  },
];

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

function isSection(value: string | null): value is Section {
  return value !== null && value in SECTION_DETAILS;
}

function getDefaultTab(section: Section) {
  return SECTION_DETAILS[section].tabs[0]?.value ?? "";
}

function getSubTabs(section: Section, pathname: string): SubTab[] {
  return SECTION_DETAILS[section].tabs.map((tab) => ({
    ...tab,
    href: `${pathname}?section=${section}&subtab=${tab.value}`,
  }));
}

export function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [migrationMonitor, setMigrationMonitor] = useState<ReactNode | null>(null);
  const [miniAppDrawer, setMiniAppDrawer] = useState<ReactNode | null>(null);
  const [miniAppDrawerDismissed, setMiniAppDrawerDismissed] = useState(false);
  const handleMigrationMonitorChange = useCallback((monitor: ReactNode | null) => {
    setMigrationMonitor(monitor);
  }, []);
  const handleMiniAppDrawerChange = useCallback((content: ReactNode | null) => {
    setMiniAppDrawer(content);
    if (content) setMiniAppDrawerDismissed(false);
  }, []);

  const requestedSection = searchParams.get("section");
  const section: Section = isSection(requestedSection) ? requestedSection : "overview";
  const requestedTab = searchParams.get("subtab");
  const activeTab = SECTION_DETAILS[section].tabs.some((tab) => tab.value === requestedTab)
    ? requestedTab ?? getDefaultTab(section)
    : getDefaultTab(section);

  function navigateToSection(id: string) {
    if (!isSection(id)) return;
    const tab = getDefaultTab(id);
    const query = new URLSearchParams();
    query.set("section", id);
    if (tab) query.set("subtab", tab);
    router.push(`${pathname}?${query.toString()}`, { scroll: false });
  }

  function renderSection() {
    switch (section) {
      case "database":
        return activeTab === "app-databases"
          ? <MiniAppManager activeTab="installed" onDrawerChange={handleMiniAppDrawerChange} />
          : <DatabaseManager activeTab={activeTab} onMigrationMonitorChange={handleMigrationMonitorChange} />;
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
      title={section === "database" && activeTab === "app-databases" ? "Mini-App Command Center" : details.title}
      description={section === "database" && activeTab === "app-databases" ? "Manage the apps connected to MainApp." : details.description}
      roleLabel="Super Admin"
      navGroups={NAV_GROUPS}
      tabParam="section"
      subTabParam="subtab"
      subTabs={getSubTabs(section, pathname)}
      rightDrawerSlot={section === "database" && activeTab === "migration" ? migrationMonitor : section === "database" && activeTab === "app-databases" ? miniAppDrawer : undefined}
      activeItemId={section}
      onNavigate={navigateToSection}
      features={{
        search: false,
        rightDrawer: true,
        banner: false,
      }}
    >
      <div className="min-h-0 w-full flex-1">{renderSection()}</div>
    </DashboardShell>
  );
}
