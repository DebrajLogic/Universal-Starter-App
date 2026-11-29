// Admin action for publishing or hiding a product.
import { Eye, EyeOff } from "lucide-react";

export function ProductVisibilityButton({
  active,
  onClick,
  disabled = false,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={active ? "Hide product" : "Publish product"}
      className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_3 disabled:opacity-50"
    >
      {active ? <EyeOff size={14} /> : <Eye size={14} />}
    </button>
  );
}
