// Admin action for hiding or restoring a customer review.
export function ReviewVisibilityButton({
  visible,
  onClick,
  disabled = false,
}: {
  visible: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border border-color_3 px-3 py-2 text-xs font-semibold disabled:opacity-50"
    >
      {visible ? "Hide review" : "Show review"}
    </button>
  );
}
