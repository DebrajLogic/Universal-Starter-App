// Compact stock adjustment control for product management.
import { Minus, Plus } from "lucide-react";

export function ProductStockControl({
  stock,
  onChange,
  disabled = false,
}: {
  stock: number;
  onChange: (nextStock: number) => void;
  disabled?: boolean;
}) {
  const safeStock = Math.max(0, Math.floor(Number(stock) || 0));

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, safeStock - 1))}
        disabled={disabled || safeStock === 0}
        aria-label="Decrease stock"
        className="rounded-md border border-color_3 p-1.5 disabled:opacity-30"
      >
        <Minus size={13} />
      </button>
      <span className="min-w-8 text-center text-xs font-semibold tabular-nums">{safeStock}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(99999, safeStock + 1))}
        disabled={disabled || safeStock >= 99999}
        aria-label="Increase stock"
        className="rounded-md border border-color_3 p-1.5 disabled:opacity-30"
      >
        <Plus size={13} />
      </button>
    </div>
  );
}
