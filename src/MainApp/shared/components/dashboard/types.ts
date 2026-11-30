// ============================================================================
// DASHBOARD TYPES
// Shared shapes used by the shell, navigation, and dashboard playground.
// ============================================================================
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type NavigationItem = {
  id: string;
  label: string;
  href?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
};

export type NavigationGroup = {
  label?: string;
  items: NavigationItem[];
};

export type SubTab = {
  id: string;
  label: string;
  value: string;
  href: string;
};

export type DashboardLabOrderStatus = "placed" | "processing" | "shipped" | "delivered" | "cancelled";

export type DashboardLabData = {
  generatedAt: string;
  currentUser: { id: string; name: string; email: string; role: "user" | "admin" | "super_admin" };
  accountOrders: Array<{ id: string; status: DashboardLabOrderStatus; total: number; subtotal: number; shipping: number; createdAt: string; itemCount: number; address: string; items: Array<{ name: string; image: string; quantity: number; price: number }> }>;
  accountNotifications: Array<{ id: string; user_id: string; title: string; message: string; created_at?: string; read_at?: string; product_name?: string; product_image?: string; href?: string }>;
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
  recentOrders: Array<{ id: string; customerName: string; status: DashboardLabOrderStatus; total: number; createdAt: string; itemCount: number; items: Array<{ name: string; image: string; quantity: number }> }>;
  products: Array<{ id: string; name: string; category: string; price: number; compareAtPrice: number | null; discountPercent: number; description: string; images: string[]; stock: number; active: boolean; image: string }>;
  lowStockItems: Array<{ id: string; name: string; stock: number; category: string; image: string; images: string[] }>;
  reviews: Array<{ id: string; customerName: string; productName: string; productImage: string; productImages: string[]; rating: number; body: string; visible: boolean; createdAt: string }>;
};

// Keep the earlier exported type names working during the migration.
export type DashboardOrderStatus = DashboardLabOrderStatus;
export type DashboardData = DashboardLabData;
