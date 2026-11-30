"use client";

// ============================================================================
// DATA MANAGER VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import DataManagerClient from "@/app/control-center/data-manager/DataManagerClient";
import type { MainAppDashboardViewProps } from "./types";

export function DataManagerView(_props: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATA-MANAGER-VIEW"><DataManagerClient/></div>
  );
}
