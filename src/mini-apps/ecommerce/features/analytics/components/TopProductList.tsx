import { money } from "../../../shared/lib/formatters";
import { ProgressBar } from "./ProgressBar";

export type TopProductMetric = { id: string; name: string; unitsSold: number; revenue: number };

export function TopProductList({ products }: { products: TopProductMetric[] }) {
  const maxUnits = Math.max(1, ...products.map(product => product.unitsSold));
  if (!products.length) return <p className="rounded-xl bg-color_2 p-5 text-sm text-color_5">Sales data will appear here when customers place orders.</p>;
  return <section className="rounded-2xl border border-color_3 bg-color_1 p-5">
    <h3 className="font-semibold">Top products</h3>
    <div className="mt-4 space-y-4">
      {products.map(product => <div key={product.id}>
        <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{product.name}</span><span className="text-color_5">{product.unitsSold} sold · {money(product.revenue)}</span></div>
        <div className="mt-2"><ProgressBar value={product.unitsSold} max={maxUnits} /></div>
      </div>)}
    </div>
  </section>;
}
