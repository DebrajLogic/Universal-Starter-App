"use client";

// ============================================================================
// MIGRATION VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import { DataMigration } from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/data-migration/DataMigration";
import type { MainAppDashboardViewProps } from "./types";

export function MigrationView({ onMigrationMonitorChange }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-MIGRATION-VIEW">
      <DataMigration onMonitorChange={onMigrationMonitorChange} />
    </div>
  );
}
