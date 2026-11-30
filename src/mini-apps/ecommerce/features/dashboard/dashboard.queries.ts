import "server-only";

import { auth, db } from "@/MainApp/server";
import type { DashboardLabData, DashboardLabOrderStatus } from "@/MainApp/shared/components/dashboard/types";
import { ProductSchema } from "../products/products.types";
import { OrderSchema } from "../orders/orders.types";
import { ReviewSchema } from "../reviews/reviews.types";
import { notifications } from "@/shared/notifications";
import { getNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

const ORDER_STATUSES: DashboardLabOrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];

function safeDate(value?: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function getDashboardLabData(): Promise<DashboardLabData> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "super_admin")) {
    throw new Error("Only a super admin can view the Dashboard Lab.");
  }

  // Read each collection once. The Playground uses these records for its live
  // dashboard views and admin controls, with the existing Ecommerce schemas.
  const [rawProducts, rawOrders, rawReviews, rawCategories, accountNotifications, notificationPreferences] = await Promise.all([
    db.getAll<unknown>("ecom_products"),
    db.getAll<unknown>("ecom_orders"),
    db.getAll<unknown>("ecom_reviews"),
    db.getAll<{ name?: string }>("ecom_categories"),
    notifications.getForUser(user.id),
    getNotificationPreferences(),
  ]);

  const products = rawProducts.flatMap((row) => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const orders = rawOrders.flatMap((row) => {
    const parsed = OrderSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  }).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  const reviews = rawReviews.flatMap((row) => {
    const parsed = ReviewSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  }).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

  const productById = new Map(products.map((product) => [product.id, product]));
  const deliveredOrders = orders.filter((order) => order.status === "delivered");
  const deliveredRevenue = deliveredOrders.reduce((sum, order) => sum + order.total, 0);
  const customersWithOrders = new Set(orders.map((order) => order.user_id)).size;
  const visibleReviews = reviews.filter((review) => review.visible);
  const averageRating = visibleReviews.length
    ? visibleReviews.reduce((sum, review) => sum + review.rating, 0) / visibleReviews.length
    : 0;

  const orderStatusCounts = Object.fromEntries(
    ORDER_STATUSES.map((status) => [status, orders.filter((order) => order.status === status).length]),
  ) as Record<DashboardLabOrderStatus, number>;

  const productTotals = new Map<string, { name: string; category: string; image: string; images: string[]; units: number; revenue: number }>();
  const categoryTotals = new Map<string, number>();
  for (const order of deliveredOrders) {
    for (const item of order.items) {
      const product = productById.get(item.product_id);
      const category = item.category || product?.category || "Other";
      const revenue = item.price * item.quantity;
      const current = productTotals.get(item.product_id) || {
        name: item.name || product?.name || "Product",
        category,
        image: product?.images?.[0] || product?.image || item.image || "",
        images: product?.images?.length ? product.images : product?.image ? [product.image] : item.image ? [item.image] : [],
        units: 0,
        revenue: 0,
      };
      current.units += item.quantity;
      current.revenue += revenue;
      productTotals.set(item.product_id, current);
      categoryTotals.set(category, (categoryTotals.get(category) || 0) + revenue);
    }
  }

  const now = new Date();
  const dayStarts = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const dailySales = dayStarts.map((day) => {
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    const matching = deliveredOrders.filter((order) => {
      const createdAt = safeDate(order.created_at);
      return createdAt && createdAt >= day && createdAt < nextDay;
    });
    return {
      label: day.toLocaleDateString("en-IN", { weekday: "short" }),
      revenue: matching.reduce((sum, order) => sum + order.total, 0),
      orders: matching.length,
    };
  });

  const productsForDashboard = products
    .map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      compareAtPrice: product.compare_at_price ?? null,
      discountPercent: product.discount_percent ?? 0,
      description: product.description || "",
      images: product.images || (product.image ? [product.image] : []),
      stock: product.stock,
      active: product.active,
      image: product.images?.[0] || product.image || "",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const lowStockItems = productsForDashboard
    .filter((product) => product.active && product.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8)
    .map(({ id, name, stock, category, image, images }) => ({ id, name, stock, category, image, images }));

  return {
    generatedAt: now.toISOString(),
    metrics: {
      totalOrders: orders.length,
      deliveredOrders: deliveredOrders.length,
      deliveredRevenue,
      averageOrderValue: deliveredOrders.length ? deliveredRevenue / deliveredOrders.length : 0,
      totalProducts: products.length,
      activeProducts: products.filter((product) => product.active).length,
      lowStockProducts: products.filter((product) => product.active && product.stock > 0 && product.stock <= 5).length,
      outOfStockProducts: products.filter((product) => product.active && product.stock === 0).length,
      customersWithOrders,
      visibleReviews: visibleReviews.length,
      averageRating,
    },
    orderStatusCounts,
    dailySales,
    topProducts: [...productTotals.entries()]
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6),
    categorySales: [...categoryTotals.entries()]
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue),
    currentUser: { id: user.id, name: user.name, email: user.email, role: user.role },
    categories: [...new Set([...rawCategories.map(category => (category.name || "").trim()), ...products.map(product => product.category.trim())].filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    accountOrders: orders.filter((order) => order.user_id === user.id).map((order) => ({
      id: order.id,
      status: order.status,
      total: order.total,
      subtotal: order.subtotal,
      shipping: order.shipping,
      createdAt: order.created_at || "",
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      address: order.address,
      items: order.items.map(item => ({
        product_id: item.product_id,
        name: item.name,
        image: item.image || productById.get(item.product_id)?.images?.[0] || productById.get(item.product_id)?.image || "",
        category: item.category || productById.get(item.product_id)?.category || "",
        quantity: item.quantity,
        price: item.price,
      })),
    })),
    accountReviews: reviews.filter(review => review.user_id === user.id),
    accountNotifications,
    notificationPreferences,
    recentOrders: orders.map((order) => ({
      id: order.id,
      customerName: order.customer_name || "Customer",
      customerEmail: order.customer_email || "",
      address: order.address || "",
      status: order.status,
      total: order.total,
      subtotal: order.subtotal,
      shipping: order.shipping,
      createdAt: order.created_at || "",
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      items: order.items.map(item => ({ name: item.name, image: item.image || productById.get(item.product_id)?.images?.[0] || productById.get(item.product_id)?.image || "", quantity: item.quantity, price: item.price })),
    })),
    products: productsForDashboard,
    lowStockItems,
    reviews: reviews.map((review) => ({
      id: review.id,
      customerName: review.customer_name,
      productName: productById.get(review.product_id)?.name || "Product",
      productImage: productById.get(review.product_id)?.images?.[0] || productById.get(review.product_id)?.image || "",
      productImages: productById.get(review.product_id)?.images || (productById.get(review.product_id)?.image ? [productById.get(review.product_id)!.image!] : []),
      rating: review.rating,
      body: review.body,
      visible: review.visible,
      createdAt: review.created_at || "",
    })),
  };
}
