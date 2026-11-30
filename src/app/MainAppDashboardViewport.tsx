"use client";

// ============================================================================
// MAINAPP DASHBOARD VIEWPORT
// Selects one focused view. Each view lives in its own file and owns only its
// presentation; MainAppDashboard keeps the data and action logic.
// ============================================================================
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import type { MainAppDashboardProps, MainAppDashboardViewProps } from "@/MainApp/shared/components/dashboard/mainapp/types";
import { OverviewView } from "@/MainApp/shared/components/dashboard/mainapp/OverviewView";
import { AppsView } from "@/MainApp/shared/components/dashboard/mainapp/AppsView";
import { ConfigureAppsView } from "@/MainApp/shared/components/dashboard/mainapp/ConfigureAppsView";
import { DatabaseView } from "@/MainApp/shared/components/dashboard/mainapp/DatabaseView";
import { AuthenticationView } from "@/MainApp/shared/components/dashboard/mainapp/AuthenticationView";
import { DataManagerView } from "@/MainApp/shared/components/dashboard/mainapp/DataManagerView";
import { MigrationView } from "@/MainApp/shared/components/dashboard/mainapp/MigrationView";
import { ProviderManagerView } from "@/MainApp/shared/components/dashboard/mainapp/ProviderManagerView";
import { ComponentInspectorView } from "@/MainApp/shared/components/dashboard/mainapp/ComponentInspectorView";
import { AppearanceView } from "@/MainApp/shared/components/dashboard/mainapp/AppearanceView";

export function MainAppDashboardViewport(props: MainAppDashboardProps) {
  const { section, activeDatabase, activeAuth, entries, enabledCount, isSuperAdmin, notice } = props;
  const activeDbName = DATABASE_PROVIDERS.find((item) => item.id === activeDatabase)?.name ?? activeDatabase;
  const activeAuthName = AUTH_PROVIDERS.find((item) => item.id === activeAuth)?.name ?? activeAuth;
  const pausedCount = entries.length - enabledCount;
  const viewProps: MainAppDashboardViewProps = { ...props, activeDbName, activeAuthName, pausedCount };

  return (
    <>
      {section === "overview" && <OverviewView {...viewProps} />}
      {section === "apps" && <AppsView {...viewProps} />}
      {section === "configure-apps" && <ConfigureAppsView {...viewProps} />}
      {section === "database" && <DatabaseView {...viewProps} />}
      {section === "auth" && <AuthenticationView {...viewProps} />}
      {section === "data" && <DataManagerView {...viewProps} />}
      {section === "migration" && isSuperAdmin && <MigrationView {...viewProps} />}
      {section === "providers" && <ProviderManagerView {...viewProps} />}
      {section === "inspector" && isSuperAdmin && <ComponentInspectorView {...viewProps} />}
      {section === "appearance" && <AppearanceView {...viewProps} />}
      {notice && <p role="status" className="mt-5 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs text-color_5">{notice}</p>}
    </>
  );
}
