// E-Commerce writes use MainApp's server-side database facade and active provider.
import {
  createEcommerceProduct,
  updateEcommerceProduct,
  deleteEcommerceProduct,
  createEcommerceOrder,
  updateEcommerceOrder,
  deleteEcommerceOrder,
  saveEcommerceCart,
  createEcommerceReview,
  updateEcommerceReview,
  deleteEcommerceReview,
} from "./server-actions";
import type { Product, Order, CartLine, Review } from "./types";

export const createProduct = (data: Partial<Product>) => createEcommerceProduct(data);
export const updateProduct = (id: string, data: Partial<Product>) => updateEcommerceProduct(id, data);
export const deleteProduct = (id: string) => deleteEcommerceProduct(id);
export const createOrder = (data: Omit<Partial<Order>, "id">) => createEcommerceOrder(data);
export const updateOrder = (id: string, data: Partial<Order>) => updateEcommerceOrder(id, data);
export const deleteOrder = (id: string): Promise<void> => deleteEcommerceOrder(id);
export const saveCart = (userId: string, items: CartLine[]): Promise<void> => saveEcommerceCart(userId, items);
export const createReview = (data: Omit<Partial<Review>, "id">) => createEcommerceReview(data);
export const updateReview = (id: string, data: Partial<Review>) => updateEcommerceReview(id, data);
export const deleteReview = (id: string): Promise<void> => deleteEcommerceReview(id);
