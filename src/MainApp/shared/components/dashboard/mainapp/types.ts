// ============================================================================
// MAINAPP DASHBOARD VIEW TYPES
// Shared props and data shapes for the split dashboard viewport components.
// ============================================================================
import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import {
  Activity, ArrowRight, ArrowUpRight, Boxes, CheckCircle2, CirclePause,
  Component, Database, ShieldCheck,
} from "lucide-react";
import { DashboardStatCard } from "@/MainApp/ui";
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import DataManagerClient from "@/app/control-center/data-manager/DataManagerClient";
import DatabaseMigrationStudio from "@/app/control-center/database-migration/DatabaseMigrationStudio";

type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
type Section = "overview" | "apps" | "configure-apps" | "database" | "auth" | "providers" | "data" | "migration" | "appearance" | "inspector";
type CheckState = "unknown" | "checking" | "online" | "offline";
type AppEntry = [string, { name: string; description: string; enabled: boolean }];
type Usage = Record<string, { bytes: number | null; note: string }>;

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
};
