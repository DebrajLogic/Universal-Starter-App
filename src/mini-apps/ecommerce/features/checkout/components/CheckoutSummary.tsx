// Order cost summary used by checkout.
import { money } from "../../../shared/lib/formatters";

export type CheckoutSummaryLine = {
  id: string;
  name: string;
  quantity: number;
  lineTotal: number;
  image?: string;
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
        <div key={item.id} className="flex items-center gap-3 border-b border-color_3 py-4 text-sm">
          {item.image ? <img src={item.image} alt={item.name} className="h-14 w-14 shrink-0 rounded-lg border border-color_3 object-cover" /> : <div className="h-14 w-14 shrink-0 rounded-lg border border-color_3" aria-hidden="true" />}
          <span className="min-w-0 flex-1">{item.name} × {item.quantity}</span>
          <b className="shrink-0">{money(item.lineTotal)}</b>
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
