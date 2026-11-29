import { money } from "../../../shared/lib/formatters";
import { ProgressBar } from "./ProgressBar";

export type CategoryRevenue = { name: string; revenue: number };

export function CategoryRevenueList({ categories }: { categories: CategoryRevenue[] }) {
  const maxRevenue = Math.max(1, ...categories.map(item => item.revenue));
  return <section className="rounded-2xl bg-color_2 p-5">
    <h3 className="font-semibold">Top categories</h3>
    <p className="mt-1 text-xs text-color_5">Based on delivered product revenue</p>
    {categories.length ? <div className="mt-5 space-y-4">{categories.map((item, index) => <div key={item.name}>
      <div className="flex justify-between gap-3 text-sm"><span>{item.name}{index === 0 ? " · Top category" : ""}</span><strong>{money(item.revenue)}</strong></div>
      <div className="mt-2"><ProgressBar value={item.revenue} max={maxRevenue} /></div>
    </div>)}</div> : <p className="py-10 text-center text-sm text-color_5">Category insights appear after deliveries.</p>}
  </section>;
}
