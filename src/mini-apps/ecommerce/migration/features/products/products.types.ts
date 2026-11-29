import { z } from "zod";

const productFields = {
  name: z.string().trim().min(2, "Product name must have at least 2 characters."),
  description: z.string().trim().default(""),
  category: z.string().trim().min(1, "Choose a product category."),
  price: z.coerce.number().finite("Enter a valid product price.").nonnegative("Price cannot be negative."),
  compare_at_price: z.coerce.number().finite().nonnegative().nullable().optional(),
  discount_percent: z.coerce.number().int().min(0, "Discount cannot be negative.").max(90, "Discount cannot be above 90%.").default(0),
  image: z.string().trim().optional(),
  images: z.array(z.string().trim()).default([]),
  stock: z.coerce.number().int().nonnegative("Stock must be a whole number of zero or more.").default(0),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
};

export const ProductSchema = z.object({
  id: z.string().trim().min(1, "Product ID is required."),
  ...productFields,
  created_at: z.string().optional(),
});

export const ProductInputSchema = z.object(productFields);
export const ProductUpdateSchema = ProductInputSchema.partial();

export type Product = z.infer<typeof ProductSchema>;
export type ProductInput = z.infer<typeof ProductInputSchema>;
export type ProductWriteValue = z.infer<typeof ProductUpdateSchema>;
export type ProductRecord = Product;
export type ProductFormValue = {
  name: string;
  description: string;
  category: string;
  price: string;
  discount: string;
  stock: string;
  image: string;
  images: string[];
};
