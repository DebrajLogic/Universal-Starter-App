import type { CartLine, Product } from "../../shared/types";

export type CartDetail = CartLine & { product: Product };
export type CartOwner = string;
