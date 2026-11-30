import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";
import { CartLineSchema, CartRecordSchema } from "./cart.types";

const cartSchema: CollectionSchema = {
  collection: "ecom_carts",
  insert: z.object({
    user_id: z.string().trim().min(1),
    items: z.array(CartLineSchema).default([]),
  }),
  update: z.object({
    user_id: z.string().trim().min(1).optional(),
    items: z.array(CartLineSchema).optional(),
  }),
  record: CartRecordSchema,
};

export default cartSchema;
