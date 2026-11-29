// Shared record shapes used by the new Ecommerce views and feature modules.
// Keep feature-only types inside their owning feature folder.

export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  compare_at_price?: number | null;
  discount_percent?: number;
  image?: string;
  images?: string[];
  stock: number;
  active: boolean;
  featured?: boolean;
  created_at?: string;
};

export type Review = {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string;
  customer_name: string;
  rating: number;
  body: string;
  visible?: boolean;
  verified_purchase?: boolean;
  created_at?: string;
};

export type CartLine = { product_id: string; quantity: number };

export type CartRecord = {
  id: string;
  user_id: string;
  items: CartLine[];
};

export type Order = { id: string; user_id: string; customer_name: string; status: "placed" | "processing" | "shipped" | "delivered" | "cancelled"; items: Array<{ product_id: string; quantity: number }> };
