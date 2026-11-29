// Compact quantity control for cart item rows.
import { Minus, Plus } from "lucide-react";

export function QuantityControl({
  quantity,
  max,
  onDecrease,
  onIncrease,
  disabled = false,
}: {
  quantity: number;
  max?: number;
  onDecrease: () => void;
  onIncrease: () => void;
  disabled?: boolean;
}) {
  const atLimit = typeof max === "number" && quantity >= max;

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onDecrease}
        disabled={disabled || quantity <= 1}
        aria-label="Decrease quantity"
        className="rounded-lg border border-color_3 p-2 disabled:opacity-30"
      >
        <Minus size={14} />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={disabled || atLimit}
        aria-label="Increase quantity"
        className="rounded-lg border border-color_3 p-2 disabled:opacity-30"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
