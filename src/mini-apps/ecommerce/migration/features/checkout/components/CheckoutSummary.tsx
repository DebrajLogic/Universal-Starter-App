// Order cost summary used by checkout.
import { money } from "../../../shared/lib/formatters";

export type CheckoutSummaryLine = {
  id: string;
  name: string;
  quantity: number;
  lineTotal: number;
};

export function CheckoutSummary({
  items,
  subtotal,
  shipping,
}: {
  items: CheckoutSummaryLine[];
  subtotal: number;
  shipping: number;
}) {
  return (
    <aside className="h-fit rounded-2xl bg-color_2 p-6">
      <h2 className="font-semibold">Your order</h2>
      {items.map((item) => (
        <div key={item.id} className="flex justify-between gap-3 border-b border-color_3 py-4 text-sm">
          <span>{item.name} × {item.quantity}</span>
          <b>{money(item.lineTotal)}</b>
        </div>
      ))}
      <div className="mt-4 flex justify-between text-sm">
        <span>Shipping</span>
        <span>{shipping ? money(shipping) : "Free"}</span>
      </div>
      <div className="mt-4 flex justify-between border-t border-color_3 pt-4 font-semibold">
        <span>Total</span>
        <span>{money(subtotal + shipping)}</span>
      </div>
    </aside>
  );
}
