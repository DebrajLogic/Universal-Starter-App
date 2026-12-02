import type { CollectionSchema } from "@/MainApp";
import { ProductInputSchema, ProductSchema, ProductUpdateSchema } from "./products.types";

const productSchema: CollectionSchema = {
  collection: "ecom_products",
  insert: ProductInputSchema,
  update: ProductUpdateSchema,
  record: ProductSchema,
};

export default productSchema;
