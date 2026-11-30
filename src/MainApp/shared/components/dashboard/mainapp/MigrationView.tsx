"use client";

// ============================================================================
// MIGRATION VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import MigrationStudio from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/MigrationStudio";
import type { MainAppDashboardViewProps } from "./types";

export function MigrationView({ onMigrationMonitorChange }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-MIGRATION-VIEW">
      <MigrationStudio embedded onMonitorChange={onMigrationMonitorChange} />
    </div>
  );
}
