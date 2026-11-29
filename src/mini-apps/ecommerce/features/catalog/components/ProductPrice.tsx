// Product price with an optional crossed-out comparison price.
import type { Product } from "../../../shared/types";
import { money } from "../../../shared/lib/formatters";

export function ProductPrice({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const hasDiscount =
    typeof product.compare_at_price === "number" &&
    product.compare_at_price > product.price;

  return (
    <span className={"inline-flex flex-wrap items-baseline gap-2 " + className}>
      <strong>{money(product.price)}</strong>
      {hasDiscount && (
        <span className="text-xs text-color_5 line-through">
          {money(product.compare_at_price!)}
        </span>
      )}
    </span>
  );
}
