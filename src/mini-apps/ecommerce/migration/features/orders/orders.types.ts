// Order-specific types shared by order features and their UI.
export type OrderStatus = "placed" | "processing" | "shipped" | "delivered" | "cancelled";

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
