import type { CheckoutDeliveryDetails } from "./components/CheckoutDeliveryFields";

export type CheckoutFormValue = CheckoutDeliveryDetails;
export type CheckoutResult = { id: string };
export type CheckoutPriceSummary = { subtotal: number; shipping: number; total: number };
