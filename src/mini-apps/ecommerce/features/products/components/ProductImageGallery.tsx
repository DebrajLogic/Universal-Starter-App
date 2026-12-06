"use client";
import { useState } from "react";
import type { Product } from "../../../shared/types";
import { ProductArt } from "../../../shared/components/ProductArt";

export function ProductImageGallery({ product }: { product: Product }) {
  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const [active, setActive] = useState(0);
  const selected = images[active] || images[0];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl bg-color_2">
        <ProductArt product={product} large imageOverride={selected} />
      </div>
      {images.length > 1 && <div className="flex gap-2 overflow-x-auto">
        {images.map((image, index) => <button key={image + index} type="button" onClick={() => setActive(index)} aria-label={"Show product image " + (index + 1)} aria-pressed={active === index} className={"w-16 shrink-0 overflow-hidden rounded-lg border-2 " + (active === index ? "border-color_6" : "border-transparent")}>
          <img src={image} alt="" className="aspect-square w-full object-cover" />
        </button>)}
      </div>}
    </div>
  );
}
