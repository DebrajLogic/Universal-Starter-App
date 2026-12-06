import { z } from "zod";
import { CartLineSchema } from "../../shared/record-schemas";

const phonePattern = /^\+?[0-9\s()-]{7,20}$/;
const pinPattern = /^[0-9A-Za-z -]{4,12}$/;

export const CheckoutInputSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().regex(phonePattern, "Enter a valid phone number."),
  address: z.string().trim().min(5, "Enter your street address."),
  city: z.string().trim().min(2, "Enter your city."),
  pincode: z.string().trim().regex(pinPattern, "Enter a valid PIN code."),
  cartLines: z.array(CartLineSchema).min(1, "Your bag is empty."),
});

export type CheckoutInput = z.infer<typeof CheckoutInputSchema>;
export type CheckoutDeliveryDetails = Pick<CheckoutInput, "name" | "phone" | "address" | "city"> & { postal: string };
export type CheckoutFormValue = CheckoutDeliveryDetails;
export type CheckoutResult = { id: string };
export type CheckoutPriceSummary = { subtotal: number; shipping: number; total: number };
