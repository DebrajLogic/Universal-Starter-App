// Small metric tile used by customer and admin dashboards.
import type { ReactNode } from "react";

export function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-color_2 p-5">
      {icon && <div className="text-color_5">{icon}</div>}
      <p className={icon ? "mt-4 text-3xl font-semibold" : "mt-2 text-3xl font-semibold"}>
        {value}
      </p>
      <p className="text-xs text-color_5">{label}</p>
    </section>
  );
}
