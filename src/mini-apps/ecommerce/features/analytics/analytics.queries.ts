import "server-only";
import { auth, db } from "@/MainApp/server";
import { ProductSchema, type Product } from "../products/products.types";
import { OrderSchema } from "../orders/orders.types";
import type { OrderRecord, OrderStatus } from "../orders/orders.types";
import type { AnalyticsSummary } from "./analytics.types";

const ORDER_STATUSES: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];

export async function getStoreAnalytics(): Promise<AnalyticsSummary> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view analytics.");

  const [rawOrders, rawProducts] = await Promise.all([
    db.getAll<unknown>("ecom_orders"),
    db.getAll<unknown>("ecom_products"),
  ]);
  const validOrders: OrderRecord[] = rawOrders.flatMap(row => {
    const parsed = OrderSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const products: Product[] = rawProducts.flatMap(row => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const deliveredOrders = validOrders.filter(order => order.status === "delivered");
  const deliveredRevenue = deliveredOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0);
  const deliveredUnits = deliveredOrders.reduce((sum, order) => sum + (order.items ?? []).reduce((total, item) => total + (Number(item.quantity) || 0), 0), 0);
  const categoryTotals = new Map<string, number>();
  const productTotals = new Map<string, { name: string; image?: string; category?: string; units: number; revenue: number }>();

  for (const order of deliveredOrders) {
    for (const item of order.items ?? []) {
      const units = Math.max(0, Number(item.quantity) || 0);
      const revenue = Math.max(0, Number(item.price) || 0) * units;
      const product = products.find(candidate => candidate.id === item.product_id);
      const category = item.category || product?.category || "Other";
      categoryTotals.set(category, (categoryTotals.get(category) || 0) + revenue);
      const current = productTotals.get(item.product_id) || {
        name: item.name || product?.name || "Product",
        image: item.image || product?.image,
        category,
        units: 0,
        revenue: 0,
      };
      current.units += units;
      current.revenue += revenue;
      productTotals.set(item.product_id, current);
    }
  }

  const categorySales = [...categoryTotals.entries()]
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue);
  const bestSellers = [...productTotals.entries()]
    .map(([product_id, item]) => ({ product_id, ...item }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 10);
  const statusCounts = Object.fromEntries(ORDER_STATUSES.map(status => [status, validOrders.filter(order => order.status === status).length])) as Record<OrderStatus, number>;

  return {
    deliveredOrders,
    deliveredRevenue,
    deliveredUnits,
    averageOrderValue: deliveredOrders.length ? deliveredRevenue / deliveredOrders.length : 0,
    categorySales,
    bestSellers,
    statusCounts,
  };
}
