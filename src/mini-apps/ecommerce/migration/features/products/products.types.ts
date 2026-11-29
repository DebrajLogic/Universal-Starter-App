import type { Product } from "../../shared/types";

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

export type ProductWriteValue = Partial<Product>;
export type ProductRecord = Product;
