import { z } from "zod";
import { CartLineSchema } from "../cart/cart.types";

export const OrderStatusSchema = z.enum(["placed", "processing", "shipped", "delivered", "cancelled"]);
export const OrderItemSchema = z.object({
  product_id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  price: z.coerce.number().finite().nonnegative(),
  quantity: z.coerce.number().int().min(1),
  image: z.string().optional(),
  category: z.string().optional(),
});

export const OrderSchema = z.object({
  id: z.string().trim().min(1),
  user_id: z.string().trim().min(1),
  customer_name: z.string().trim().default(""),
  customer_email: z.string().trim().default(""),
  items: z.array(OrderItemSchema).default([]),
  subtotal: z.coerce.number().finite().nonnegative(),
  shipping: z.coerce.number().finite().nonnegative().default(0),
  total: z.coerce.number().finite().nonnegative(),
  status: OrderStatusSchema,
  address: z.string().trim().default(""),
  created_at: z.string().optional(),
});

export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type OrderRecord = z.infer<typeof OrderSchema>;
export type OrderInputLine = z.infer<typeof CartLineSchema>;
