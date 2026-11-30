// Ecommerce server entry. Resolves routes and role access before loading views.
import { notFound } from "next/navigation";
import { auth } from "@/MainApp/server";
import type { AuthUser } from "@/MainApp/server";
import { StorefrontView } from "./views/public/StorefrontView";
import { ProductDetailsView } from "./views/public/ProductDetailsView";
import { CartView } from "./views/public/CartView";
import { CheckoutView } from "./views/public/CheckoutView";
import { ThankYouView } from "./views/public/ThankYouView";
import { CustomerDashboardView } from "./views/user/CustomerDashboardView";
import { CustomerOrdersView } from "./views/user/CustomerOrdersView";
import { Dashboard as AdminDashboardView } from "./views/admin/dashboard/store/Dashboard";
import { Orders as AdminOrdersView } from "./views/admin/dashboard/store/Orders";
import { Analytics as AdminAnalyticsView } from "./views/admin/dashboard/store/Analytics";
import { Products as AdminProductsView } from "./views/admin/dashboard/store/Products";
import { Reviews as AdminReviewsView } from "./views/admin/dashboard/store/Reviews";
import { Dashboard as DashboardView } from "./views/admin/dashboard";

type RequiredRole = "public" | "user" | "admin";
const ROUTES: Record<string, RequiredRole> = {
  public: "public", product: "public", cart: "public", checkout: "public",
  "thank-you": "user", dashboard: "user", "dashboard/notifications": "user",
  "dashboard/settings": "user", orders: "user", admin: "admin",
  "admin/orders": "admin", "admin/analytics": "admin",
  "admin/products": "admin", "admin/reviews": "admin", "admin/dashboard": "admin", "admin/lab": "admin",
};

export default async function EcommerceMigrationApp({ slug = [] }: { slug?: string[] }) {
  const route = slug.join("/") || "public";
  const routeKey = slug.length === 2 && slug[0] === "product" && slug[1] ? "product"
    : slug.length === 2 && slug[0] === "thank-you" && slug[1] ? "thank-you" : route;
  const requiredRole = ROUTES[routeKey];
  if (!requiredRole) notFound();
  const user: AuthUser | null = await auth.getCurrentUser();
  if (!auth.hasAccess(user?.role, requiredRole)) notFound();

  if (route === "public") return <StorefrontView slug={slug} />;
  if (routeKey === "product") return <ProductDetailsView productId={slug[1]} slug={slug} />;
  if (route === "cart") return <CartView slug={slug} />;
  if (route === "checkout") return <CheckoutView slug={slug} />;
  if (routeKey === "thank-you") return <ThankYouView orderId={slug[1]} slug={slug} />;
  if (route === "dashboard") return <CustomerDashboardView slug={slug} />;
  if (route === "dashboard/notifications") return <CustomerDashboardView tab="notifications" slug={slug} />;
  if (route === "dashboard/settings") return <CustomerDashboardView tab="settings" slug={slug} />;
  if (route === "orders") return <CustomerOrdersView slug={slug} />;
  if (route === "admin/dashboard" || route === "admin/lab") {
    if (user?.role !== "super_admin") notFound();
    return <DashboardView />;
  }
  if (route === "admin") return <AdminDashboardView slug={slug} isSuperAdmin={user?.role === "super_admin"} />;
  if (route === "admin/orders") return <AdminOrdersView slug={slug} />;
  if (route === "admin/products") return <AdminProductsView slug={slug} />;
  if (route === "admin/reviews") return <AdminReviewsView slug={slug} />;
  if (route === "admin/analytics") return <AdminAnalyticsView slug={slug} />;
  notFound();
}
