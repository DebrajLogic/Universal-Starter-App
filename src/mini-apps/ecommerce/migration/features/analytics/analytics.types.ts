import type { OrderStatus, OrderRecord } from "../orders/orders.types";

export type CategoryRevenue = { name: string; revenue: number };
export type BestSeller = { product_id: string; name: string; image?: string; category?: string; units: number; revenue: number };
export type AnalyticsSummary = {
  deliveredOrders: OrderRecord[];
  deliveredRevenue: number;
  deliveredUnits: number;
  averageOrderValue: number;
  categorySales: CategoryRevenue[];
  bestSellers: BestSeller[];
  statusCounts: Record<OrderStatus, number>;
};
