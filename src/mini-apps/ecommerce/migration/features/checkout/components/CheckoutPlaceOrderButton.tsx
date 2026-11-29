export function CheckoutPlaceOrderButton({
  busy = false,
  disabled = false,
  label = "Place order",
}: {
  busy?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  return <button type="submit" disabled={busy || disabled} className="w-full rounded-full bg-color_6 px-5 py-3.5 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-50">
    {busy ? "Placing order…" : label}
  </button>;
}
