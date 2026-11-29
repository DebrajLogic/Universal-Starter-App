export type { Product } from "../features/products/products.types";
export type { CartLine, CartRecord } from "../features/cart/cart.types";
export type { OrderItem, OrderRecord, OrderRecord as Order, OrderStatus } from "../features/orders/orders.types";
export type { Review } from "../features/reviews/reviews.types";

export type SavedProductPrompt = { id: string; name: string; body: string; created_at?: string };
