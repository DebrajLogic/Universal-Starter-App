"use client";

export type DashboardCategoryTab = {
  id: string;
  label: string;
  count?: number;
};

export function DashboardCategoryTabs({
  items,
  value,
  onChange,
  ariaLabel = "View categories",
}: {
  items: DashboardCategoryTab[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex max-w-full gap-2 overflow-x-auto pb-1">
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={"inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition " + (
              active
                ? "border-color_6 bg-color_6 text-white shadow-sm"
                : "border-color_3 bg-color_1 text-color_5 hover:border-color_6 hover:text-color_4"
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className={"min-w-5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums " + (
                active ? "bg-white/20 text-white" : "bg-color_2 text-color_5"
              )}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
