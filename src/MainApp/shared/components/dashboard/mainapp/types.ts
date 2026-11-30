// ============================================================================
// MAINAPP DASHBOARD VIEW TYPES
// Shared data and action contracts for each dashboard view component.
// ============================================================================
import type { Dispatch, ReactNode, SetStateAction } from "react";

export type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
export type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
export type Section = "overview" | "apps" | "configure-apps" | "database" | "auth" | "providers" | "data" | "migration" | "appearance" | "inspector";
export type CheckState = "unknown" | "checking" | "online" | "offline";
export type AppEntry = [string, { name: string; description: string; enabled: boolean }];
export type Usage = Record<string, { bytes: number | null; note: string }>;

export type MainAppDashboardProps = {
  section: Section;
  entries: AppEntry[];
  settings: Record<string, MiniAppSetting>;
  enabledCount: number;
  activeDatabase: DatabaseProvider;
  activeAuth: string;
  availableDatabases: DatabaseProvider[];
  databaseChecks: Record<string, CheckState>;
  authCheck: CheckState;
  databaseUsage: Usage | null;
  providerMessage: string;
  providerBusy: string;
  busy: Record<string, boolean>;
  isSuperAdmin?: boolean;
  componentInspectorEnabled: boolean;
  mode: string;
  theme: { name: string };
  themes: any[];
  notice: string;
  setSection: (section: Section) => void;
  launchHref: (id: string) => string;
  updateApp: (id: string, patch: Partial<MiniAppSetting>) => Promise<void>;
  setDatabaseUsage: Dispatch<SetStateAction<Usage | null>>;
  testDatabase: (id: string) => Promise<void>;
  activateDatabase: (id: DatabaseProvider) => Promise<void>;
  testAuth: () => Promise<void>;
  activateAuth: () => Promise<void>;
  setProviderMessage: Dispatch<SetStateAction<string>>;
  setProviderBusy: Dispatch<SetStateAction<string>>;
  setAvailableDatabases: Dispatch<SetStateAction<DatabaseProvider[]>>;
  toggleComponentInspector: () => void;
  toggleMode: () => void;
  setTheme: (name: string) => void;
  onMigrationMonitorChange?: (monitor: ReactNode | null) => void;
};

export type MainAppDashboardViewProps = MainAppDashboardProps & {
  activeDbName: string;
  activeAuthName: string;
  pausedCount: number;
};
