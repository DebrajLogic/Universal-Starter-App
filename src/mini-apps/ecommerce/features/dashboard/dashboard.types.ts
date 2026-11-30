export type DashboardLabOrderStatus = "placed" | "processing" | "shipped" | "delivered" | "cancelled";

import type { Review } from "../reviews/reviews.types";

export type DashboardLabData = {
  generatedAt: string;
  currentUser: { id: string; name: string; email: string; role: "user" | "admin" | "super_admin" };
  accountOrders: Array<{ id: string; status: DashboardLabOrderStatus; total: number; subtotal: number; shipping: number; createdAt: string; itemCount: number; address: string; items: Array<{ product_id: string; name: string; image: string; category?: string; quantity: number; price: number }> }>;
  accountReviews: Review[];
  accountNotifications: Array<{ id: string; user_id: string; title: string; message: string; created_at?: string; read_at?: string; product_name?: string; product_image?: string; order_id?: string; href?: string }>;
  notificationPreferences: { emailUpdates: boolean; orderAlerts: boolean };
  metrics: {
    totalOrders: number; deliveredOrders: number; deliveredRevenue: number; averageOrderValue: number;
    totalProducts: number; activeProducts: number; lowStockProducts: number; outOfStockProducts: number;
    customersWithOrders: number; visibleReviews: number; averageRating: number;
  };
  orderStatusCounts: Record<DashboardLabOrderStatus, number>;
  dailySales: Array<{ label: string; revenue: number; orders: number }>;
  topProducts: Array<{ id: string; name: string; category: string; image: string; images: string[]; units: number; revenue: number }>;
  categorySales: Array<{ name: string; revenue: number }>;
  categories: string[];
  recentOrders: Array<{ id: string; customerName: string; customerEmail: string; address: string; status: DashboardLabOrderStatus; total: number; subtotal: number; shipping: number; createdAt: string; itemCount: number; items: Array<{ name: string; image: string; quantity: number; price: number }> }>;
  products: Array<{ id: string; name: string; category: string; price: number; compareAtPrice: number | null; discountPercent: number; description: string; images: string[]; stock: number; active: boolean; image: string }>;
  lowStockItems: Array<{ id: string; name: string; stock: number; category: string; image: string; images: string[] }>;
  reviews: Array<{ id: string; customerName: string; productName: string; productImage: string; productImages: string[]; rating: number; body: string; visible: boolean; createdAt: string }>;
};

export type DashboardOrderStatus = DashboardLabOrderStatus;
export type DashboardData = DashboardLabData;
