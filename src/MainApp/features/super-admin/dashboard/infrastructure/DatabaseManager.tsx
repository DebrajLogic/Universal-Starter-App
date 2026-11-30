import { ManagerView } from "../ManagerView";

export const DATABASE_TABS = [
  { id: "database-overview", label: "Overview", value: "overview" },
  { id: "database-connections", label: "Connections", value: "connections" },
  { id: "database-tables", label: "Tables", value: "tables" },
  { id: "database-backups", label: "Backups", value: "backups" },
];

const CONTENT = {
  overview: {
    title: "Database overview",
    description: "A sample snapshot of the platform database.",
    stats: [
      { label: "Database status", value: "Healthy", detail: "Sample status" },
      { label: "Active connections", value: "12", detail: "Of 100 sample connections" },
      { label: "Storage used", value: "2.4 GB", detail: "Of 10 GB sample capacity" },
    ],
    rows: [
      { label: "Primary database", value: "Connected", status: "healthy" as const },
      { label: "Read replica", value: "Connected", status: "healthy" as const },
    ],
  },
  connections: {
    title: "Database connections",
    description: "Sample connection activity.",
    stats: [
      { label: "Active", value: "12", detail: "Current sample count" },
      { label: "Idle", value: "4", detail: "Waiting for work" },
      { label: "Connection limit", value: "100", detail: "Sample limit" },
    ],
    rows: [
      { label: "Main application", value: "Connected", status: "healthy" as const },
      { label: "Background worker", value: "Connected", status: "healthy" as const },
    ],
  },
  tables: {
    title: "Database tables",
    description: "Example tables registered in the platform.",
    stats: [
      { label: "Tables", value: "24", detail: "Sample table count" },
      { label: "Records", value: "18,420", detail: "Sample record count" },
      { label: "Largest table", value: "orders", detail: "Sample table name" },
    ],
    rows: [
      { label: "users", value: "1,284 rows" },
      { label: "mini_apps", value: "6 rows" },
      { label: "orders", value: "8,940 rows" },
    ],
  },
  backups: {
    title: "Database backups",
    description: "Example backup schedule and latest run.",
    stats: [
      { label: "Last backup", value: "09:30", detail: "Today · sample time" },
      { label: "Backup size", value: "640 MB", detail: "Sample size" },
      { label: "Schedule", value: "Daily", detail: "Sample schedule" },
    ],
    rows: [
      { label: "Latest backup", value: "Completed", status: "healthy" as const },
      { label: "Previous backup", value: "Completed", status: "healthy" as const },
    ],
  },
};

type Props = { activeTab: string };

export function DatabaseManager({ activeTab }: Props) {
  const content = CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.overview;
  return <ManagerView {...content} />;
}
