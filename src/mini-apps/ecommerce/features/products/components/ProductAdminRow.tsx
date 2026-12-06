import type { Product } from "../../../shared/types";
import { ProductArt } from "../../../shared/components/ProductArt";
import { ProductPrice } from "../../../shared/components/ProductPrice";
import { ProductStockBadge } from "./ProductStockBadge";
import { ProductStockControl } from "./ProductStockControl";
import { ProductVisibilityButton } from "./ProductVisibilityButton";

export function ProductAdminRow({
  product,
  busy = false,
  onStockChange,
  onToggleVisibility,
  onEdit,
  onDelete,
}: {
  product: Product;
  busy?: boolean;
  onStockChange: (stock: number) => void;
  onToggleVisibility: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-wrap items-center gap-4 border-b border-color_3 p-4 last:border-0">
      <div className="w-20 shrink-0 overflow-hidden rounded-xl">
        <ProductArt product={product} square />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{product.name}</h3>
          <ProductStockBadge stock={product.stock} />
          {!product.active && <span className="rounded-full bg-color_3 px-2.5 py-1 text-[10px]">Hidden</span>}
        </div>
        <p className="mt-1 text-xs text-color_5">{product.category}</p>
        <ProductPrice product={product} className="mt-2 text-sm" />
      </div>
      <div className="flex items-center gap-3">
        <ProductStockControl stock={product.stock} onChange={onStockChange} disabled={busy} />
        <ProductVisibilityButton active={product.active} onClick={onToggleVisibility} disabled={busy} />
        <button type="button" onClick={onEdit} disabled={busy} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold disabled:opacity-50">Edit</button>
        <button type="button" onClick={onDelete} disabled={busy} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-50">Delete</button>
      </div>
    </article>
  );
}
