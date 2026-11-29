// Stock state label for product cards and admin lists.
export function ProductStockBadge({ stock }: { stock: number }) {
  const safeStock = Math.max(0, Number(stock) || 0);
  const state =
    safeStock === 0
      ? { label: "Out of stock", style: "bg-red-50 text-red-700" }
      : safeStock <= 5
        ? { label: "Low stock", style: "bg-amber-50 text-amber-700" }
        : { label: "In stock", style: "bg-emerald-50 text-emerald-700" };

  return (
    <span className={"inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold " + state.style}>
      {state.label}
    </span>
  );
}
