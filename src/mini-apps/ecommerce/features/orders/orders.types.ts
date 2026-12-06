// SA-ECOM-ORDER-FEATURE-TYPES
// Keep the orders feature API stable while shared record rules live in /shared.

export {
  OrderItemSchema,
  OrderSchema,
  OrderStatusSchema,
} from "../../shared/record-schemas";
export type {
  OrderItem,
  OrderRecord,
  OrderStatus,
} from "../../shared/types";
