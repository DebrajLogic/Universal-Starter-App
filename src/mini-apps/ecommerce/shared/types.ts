// SA-ECOM-SHARED-DATA-TYPES
// Keep records used by more than one Ecommerce feature in one shared place.

export type Product = {
  id: string;
  name: string;
  slug?: string;
  description: string;
  category: string;
  price: number;
  compare_at_price?: number | null;
  discount_percent: number;
  image?: string;
  images: string[];
  stock: number;
  active: boolean;
  featured: boolean;
  created_at?: string;
};

export type CartLine = {
  product_id: string;
  quantity: number;
};

export type CartRecord = {
  id: string;
  user_id: string;
  items: CartLine[];
  created_at?: string;
};

export type CartDetail = CartLine & { product: Product };

export type OrderStatus =
  | "placed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderItem = {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  category?: string;
};

export type OrderRecord = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  address: string;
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
  visible: boolean;
  verified_purchase: boolean;
  created_at?: string;
};

export type SavedProductPrompt = {
  id: string;
  name: string;
  body: string;
  created_at?: string;
};
