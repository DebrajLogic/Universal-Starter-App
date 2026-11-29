// E-Commerce reads use MainApp's server-side database facade and active provider.
import {
  readEcommerceCollection,
  readEcommerceCart,
  readEcommerceProduct,
} from "./server-actions";
import type { Product, Order, CartLine, Review } from "./types";

export async function getProducts(): Promise<Product[]> {
  return readEcommerceCollection("ecom_products") as Promise<Product[]>;
}
export async function getOrders(): Promise<Order[]> {
  return readEcommerceCollection("ecom_orders") as Promise<Order[]>;
}
export async function getProductById(id: string): Promise<Product | null> {
  return readEcommerceProduct(id);
}
export async function getCart(userId: string): Promise<CartLine[]> {
  return readEcommerceCart(userId);
}
export async function getReviews(): Promise<Review[]> {
  return readEcommerceCollection("ecom_reviews") as Promise<Review[]>;
}
