"use client";

// =============================================================================
// SECTION: TYPES (Describe the information shown in each manager view)
// =============================================================================

type Stat = {
  label: string;
  value: string;
  detail: string;
};

type Row = {
  label: string;
  value: string;
  status?: "healthy" | "warning" | "neutral";
};

type ManagerViewProps = {
  title: string;
  description: string;
  stats: Stat[];
  rows: Row[];
};

// =============================================================================
// SECTION: DISPLAY SETTINGS (Choose the color for each status)
// =============================================================================

const STATUS_CLASSES = {
  healthy: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  neutral: "bg-color_2 text-color_5",
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show stats and sample detail rows)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-MANAGER-VIEW
 * Keep this label in sync with the component's purpose.
 */
export function ManagerView({
  title,
  description,
  stats,
  rows,
}: ManagerViewProps) {
  return (
    <div className="space-y-6">
      {/* PAGE INTRODUCTION (Show the current section title) */}
      <div>
        <h2 className="text-lg font-semibold text-color_4">{title}</h2>
        <p className="mt-1 text-sm text-color_5">{description}</p>
      </div>

      {/* SUMMARY CARDS (Show the key numbers for this section) */}
      <div
        className="
          grid grid-cols-1 gap-3
          sm:grid-cols-2 xl:grid-cols-3
        "
      >
        {stats.map((stat) => (
          <section
            key={stat.label}
            className="
              rounded-xl border border-color_3
              bg-color_1 p-4
            "
          >
            <p className="text-xs font-medium text-color_5">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-color_4">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-color_5">
              {stat.detail}
            </p>
          </section>
        ))}
      </div>

      {/* DETAIL ROWS (Show the sample records for this section) */}
      <section
        className="
          overflow-hidden rounded-xl
          border border-color_3 bg-color_1
        "
      >
        <div className="border-b border-color_3 px-4 py-3">
          <h3 className="text-sm font-semibold text-color_4">
            Sample details
          </h3>
        </div>

        <div className="divide-y divide-color_3">
          {rows.map((row) => (
            <div
              key={row.label}
              className="
                flex flex-col gap-2 px-4 py-3
                sm:flex-row sm:items-center
                sm:justify-between
              "
            >
              <span className="text-sm text-color_4">
                {row.label}
              </span>
              <span
                className={
                  "w-fit rounded-full px-2.5 py-1 text-xs " +
                  "font-medium " +
                  STATUS_CLASSES[row.status ?? "neutral"]
                }
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-color_5">
        Prototype data only. No live services are connected.
      </p>
    </div>
  );
}
