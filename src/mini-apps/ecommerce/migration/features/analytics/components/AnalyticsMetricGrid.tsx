import type { ReactNode } from "react";
import { MetricCard } from "../../../shared/components/MetricCard";

export type AnalyticsMetric = { id: string; label: string; value: ReactNode; icon?: ReactNode };

export function AnalyticsMetricGrid({ metrics }: { metrics: AnalyticsMetric[] }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {metrics.map(metric => <MetricCard key={metric.id} label={metric.label} value={metric.value} icon={metric.icon} />)}
  </div>;
}
