"use client";

// ============================================================================
// MIGRATION VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import DatabaseMigrationStudio from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/DatabaseMigrationStudio";
import type { MainAppDashboardViewProps } from "./types";

export function MigrationView({ onMigrationMonitorChange }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-MIGRATION-VIEW">
      <DatabaseMigrationStudio embedded onMonitorChange={onMigrationMonitorChange} />
    </div>
  );
}
