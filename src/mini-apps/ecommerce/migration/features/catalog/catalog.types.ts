import type { Product } from "../../shared/types";

export type CatalogSort = "featured" | "newest" | "price-low" | "price-high" | "name";
export type CatalogFilters = { query: string; category: string; sort: CatalogSort };
export type CatalogProduct = Product;
export type ProductCategory = { id: string; name: string };
