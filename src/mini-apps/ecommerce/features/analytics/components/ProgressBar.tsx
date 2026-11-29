// Horizontal progress bar for sales and category breakdowns.
export function ProgressBar({
  value,
  max,
  tone = "brand",
}: {
  value: number;
  max: number;
  tone?: "brand" | "success";
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  const boundedValue = safeMax ? Math.min(safeMax, safeValue) : 0;
  const width = safeMax ? (boundedValue / safeMax) * 100 : 0;

  return (
    <div
      className="mt-2 h-2 overflow-hidden rounded-full bg-color_3"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax || 100}
      aria-valuenow={boundedValue}
    >
      <div
        className={"h-full rounded-full " + (tone === "success" ? "bg-emerald-600" : "bg-color_6")}
        style={{ width: width + "%" }}
      />
    </div>
  );
}
