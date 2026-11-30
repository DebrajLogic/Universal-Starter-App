"use client";

// ============================================================================
// MIGRATION VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import DatabaseMigrationStudio from "@/app/control-center/database-migration/DatabaseMigrationStudio";
import type { MainAppDashboardViewProps } from "./types";

export function MigrationView(_props: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-MIGRATION-VIEW"><DatabaseMigrationStudio/></div>
  );
}
