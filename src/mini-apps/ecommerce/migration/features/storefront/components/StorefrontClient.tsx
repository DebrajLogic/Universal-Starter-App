'use client';

import { useMemo, useState } from "react";
import { notify } from "@/MainApp";
import { saveCart } from "../../cart/cart.actions";
import type { CartLine, Product, Review } from "../../../shared/types";
import { StorefrontPresentation } from "./StorefrontPresentation";

type Props = {
  products: Product[];
  reviews: Review[];
  bestSellerUnits: Record<string, number>;
  purchasedProductIds: string[];
  userId: string | null;
  initialCart: CartLine[];
};

export function StorefrontClient({
  products,
  reviews,
  bestSellerUnits,
  purchasedProductIds,
  userId,
  initialCart,
}: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState<CartLine[]>(initialCart);

  const categories = useMemo(() => [
    "All",
    ...Array.from(new Set(products.filter((product) => product.active).map((product) => product.category))),
  ], [products]);

  const activeProducts = useMemo(() => {
    let result = products.filter((product) => product.active);
    if (category !== "All") result = result.filter((product) => product.category === category);
    if (query.trim()) {
      const search = query.toLowerCase();
      result = result.filter((product) =>
        (product.name + " " + product.description + " " + product.category).toLowerCase().includes(search),
      );
    }
    if (sort === "price-low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "price-high") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "newest") result = [...result].sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    if (sort === "featured") result = [...result].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return result;
  }, [products, category, query, sort]);

  const newArrivals = useMemo(() => products
    .filter((product) => product.active && product.created_at && Date.now() - new Date(product.created_at).getTime() <= 30 * 24 * 60 * 60 * 1000)
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
    .slice(0, 10), [products]);

  const bestSellers = useMemo(() => products
    .filter((product) => product.active && (bestSellerUnits[product.id] ?? 0) > 0)
    .map((product) => ({ product, units: bestSellerUnits[product.id] }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 5), [products, bestSellerUnits]);

  async function addToCart(product: Product) {
    if (product.stock < 1) {
      notify.error("This item is out of stock.");
      return;
    }

    const current = cart.find((line) => line.product_id === product.id);
    const next = current
      ? cart.map((line) => line.product_id === product.id
          ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
          : line)
      : [...cart, { product_id: product.id, quantity: 1 }];

    const previous = cart;
    setCart(next);
    try {
      await saveCart(userId ?? "guest", next);
      window.dispatchEvent(new CustomEvent("ecommerce-cart-change", {
        detail: { count: next.reduce((total, line) => total + line.quantity, 0) },
      }));
      notify.success("Added to your bag.");
    } catch (error) {
      setCart(previous);
      notify.error(error instanceof Error ? error.message : "Could not update your bag.");
    }
  }

  return (
    <StorefrontPresentation
      newArrivals={newArrivals}
      bestSellers={bestSellers}
      reviews={reviews}
      query={query}
      setQuery={setQuery}
      sort={sort}
      setSort={setSort}
      categories={categories}
      category={category}
      setCategory={setCategory}
      activeProducts={activeProducts}
      purchasedProductIds={new Set(purchasedProductIds)}
      addToCart={addToCart}
    />
  );
}
