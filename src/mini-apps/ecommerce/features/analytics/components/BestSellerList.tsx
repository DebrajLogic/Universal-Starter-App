import type { Product } from "../../../shared/types";
import { ProductArt } from "../../../shared/components/ProductArt";
import { ProgressBar } from "./ProgressBar";

export type BestSellerItem = { product: Product; units: number };

export function BestSellerList({ items }: { items: BestSellerItem[] }) {
  const maxUnits = Math.max(1, ...items.map(item => item.units));
  return <section className="rounded-2xl bg-color_2 p-5">
    <h3 className="font-semibold">Best-selling products</h3>
    <p className="mt-1 text-xs text-color_5">Ranked by units in delivered orders</p>
    {items.length ? <div className="mt-5 space-y-4">{items.map(({ product, units }) => <div key={product.id} className="flex items-center gap-3">
      <div className="w-12 shrink-0 overflow-hidden rounded-lg"><ProductArt product={product} square /></div>
      <div className="min-w-0 flex-1"><div className="flex justify-between gap-3 text-sm"><span className="truncate font-medium">{product.name}</span><strong>{units}</strong></div><div className="mt-2"><ProgressBar value={units} max={maxUnits} /></div></div>
    </div>)}</div> : <p className="py-10 text-center text-sm text-color_5">Best sellers appear after orders are delivered.</p>}
  </section>;
}
