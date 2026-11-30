"use client";

// ============================================================================
// SUPER ADMIN DASHBOARD
// Uses the shared dashboard shell with its own platform navigation.
// Feature views will be planned and added separately.
// ============================================================================
import { useState } from "react";
import {
  Activity,
  Blocks,
  Database,
  Fingerprint,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";

type SuperAdminSection =
  | "overview"
  | "database"
  | "authentication"
  | "mini-apps"
  | "users"
  | "system-health";

const NAV_GROUPS = [
  {
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
    ],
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
    items: [
      { id: "mini-apps", label: "Mini-app Manager", icon: Blocks },
    ],
  },
  {
    label: "Access & Monitoring",
    items: [
      { id: "users", label: "Users & Roles", icon: Users },
      { id: "system-health", label: "System Health", icon: Activity },
    ],
  },
] satisfies {
  label?: string;
  items: {
    id: SuperAdminSection;
    label: string;
    icon: typeof LayoutDashboard;
  }[];
}[];

const SECTION_DETAILS: Record<
  SuperAdminSection,
  { title: string; description: string }
> = {
  overview: {
    title: "Overview",
    description: "Super Admin workspace.",
  },
  database: {
    title: "Database Manager",
    description: "Platform database infrastructure.",
  },
  authentication: {
    title: "Authentication Manager",
    description: "Platform identity and authentication.",
  },
  "mini-apps": {
    title: "Mini-app Manager",
    description: "Mini-apps installed on this platform.",
  },
  users: {
    title: "Users & Roles",
    description: "Platform users and access roles.",
  },
  "system-health": {
    title: "System Health",
    description: "Platform services and health.",
  },
};

export function SuperAdminDashboard() {
  const [section, setSection] = useState<SuperAdminSection>("overview");
  const currentSection = SECTION_DETAILS[section];

  return (
    <DashboardShell
      heightMode="parent"
      isSuperAdmin={false}
      wrapperClassName="mt-0"
      brandName="Super Admin"
      brandSubtitle="Platform control"
      brandIcon={LayoutDashboard}
      eyebrow="Super Admin"
      title={currentSection.title}
      description={currentSection.description}
      roleLabel="Super Admin"
      navGroups={NAV_GROUPS}
      activeItemId={section}
      onNavigate={(id) => setSection(id as SuperAdminSection)}
      features={{
        search: false,
        rightDrawer: false,
        banner: false,
      }}
    >
      <div className="min-h-0 w-full flex-1" />
    </DashboardShell>
  );
}
