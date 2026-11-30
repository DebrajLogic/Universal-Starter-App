import type { LucideIcon } from "lucide-react";

/**
 * COMPONENT INSPECTOR: Keep data-inspector-name descriptive and specific.
 * Do not rename this React function to change the Inspector label.
 */
export function DashboardStatCard({ label, value, icon: Icon }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) {
  return (
    <div data-component-id="SA-MAINAPP-STAT-CARD" data-inspector-name="Dashboard Stat Card" data-component="DashboardStatCard" data-source="src/MainApp/shared/components/DashboardStatCard.tsx" className="rounded-xl border border-color_3 bg-color_2 p-4">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-color_1 text-color_6">
        <Icon size={16} />
      </span>
      <p className="mt-3 text-xs text-color_5">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
