import { money } from "../../../shared/lib/formatters";

export type RevenueBreakdownItem = { label: string; value: number };

export function RevenueBreakdown({ items }: { items: RevenueBreakdownItem[] }) {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  return <section className="rounded-2xl border border-color_3 bg-color_1 p-5">
    <h3 className="font-semibold">Revenue breakdown</h3>
    {items.length ? <div className="mt-4 space-y-3">{items.map(item => <div key={item.label} className="flex items-center justify-between gap-3 text-sm"><span className="text-color_5">{item.label}</span><strong>{money(item.value)}</strong></div>)}</div> : <p className="mt-3 text-sm text-color_5">No revenue data yet.</p>}
    <div className="mt-4 flex justify-between border-t border-color_3 pt-3 text-sm font-semibold"><span>Total</span><span>{money(total)}</span></div>
  </section>;
}
