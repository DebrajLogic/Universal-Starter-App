// Lightweight loading placeholders for stacked list content.
export function LoadingRows({
  count = 3,
  variant = "row",
}: {
  count?: number;
  variant?: "row" | "card";
}) {
  return (
    <div aria-busy="true" className="space-y-3">
      {Array.from({ length: Math.max(0, count) }, (_, index) => (
        <div
          key={index}
          className={
            variant === "card"
              ? "h-24 animate-pulse rounded-2xl bg-color_2"
              : "flex animate-pulse items-center justify-between gap-4 border-b border-color_3 py-4"
          }
        >
          {variant === "row" && (
            <>
              <div className="space-y-2">
                <div className="h-4 w-40 rounded bg-color_3" />
                <div className="h-3 w-28 rounded bg-color_3" />
              </div>
              <div className="h-5 w-20 rounded bg-color_3" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}
