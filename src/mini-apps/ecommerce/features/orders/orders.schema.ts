import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";
import { OrderItemSchema, OrderStatusSchema } from "./orders.types";

const orderInsert = z.object({
  user_id: z.string().trim().min(1),
  customer_name: z.string().trim().min(1),
  customer_email: z.string().trim().email(),
  items: z.array(OrderItemSchema).min(1),
  subtotal: z.coerce.number().finite().nonnegative(),
  shipping: z.coerce.number().finite().nonnegative(),
  total: z.coerce.number().finite().nonnegative(),
  status: OrderStatusSchema,
  address: z.string().trim().min(1),
  created_at: z.string().optional(),
});

const orderRecord = z.object({
  id: z.string().trim().min(1),
  user_id: z.string().trim().min(1),
  customer_name: z.string().trim().min(1),
  customer_email: z.string().trim().email(),
  items: z.array(OrderItemSchema).min(1),
  subtotal: z.coerce.number().finite().nonnegative(),
  shipping: z.coerce.number().finite().nonnegative(),
  total: z.coerce.number().finite().nonnegative(),
  status: OrderStatusSchema,
  address: z.string().trim().min(1),
  created_at: z.string().optional(),
});

const orderUpdate = z.object({
  status: OrderStatusSchema.optional(),
  customer_name: z.string().trim().min(1).optional(),
  customer_email: z.string().trim().email().optional(),
  address: z.string().trim().min(1).optional(),
});

const orderSchema: CollectionSchema = {
  collection: "ecom_orders",
  insert: orderInsert,
  update: orderUpdate,
  record: orderRecord,
};

export default orderSchema;
