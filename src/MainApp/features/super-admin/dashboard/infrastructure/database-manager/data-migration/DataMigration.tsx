"use client";

import type { ReactNode } from "react";
import MigrationStudio from "./components/MigrationStudio";

// Keep migration controls and their live monitor in the migration feature folder.
export function DataMigration({
  onMonitorChange,
}: {
  onMonitorChange?: (monitor: ReactNode | null) => void;
}) {
  return (
    <div className="space-y-4" data-inspector-name="SA-DATABASE-MANAGER-MIGRATION-VIEW">
      <MigrationStudio embedded onMonitorChange={onMonitorChange} />
    </div>
  );
}
