// ============================================================================
// ECOMMERCE — NEW SERVER ENTRY (MIGRATION)
// Follows the Content Library route/role/view pattern.
// This entry remains isolated until the migration is complete.
// ============================================================================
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
import { AdminDashboardView } from "./views/admin/AdminDashboardView";
import { AdminOrdersView } from "./views/admin/AdminOrdersView";
import { AdminAnalyticsView } from "./views/admin/AdminAnalyticsView";
import { AdminProductsView } from "./views/admin/AdminProductsView";
import { AdminReviewsView } from "./views/admin/AdminReviewsView";

type RequiredRole = "public" | "user" | "admin";
type ViewName = "public" | "user" | "admin";
type RouteConfig = { requiredRole: RequiredRole; view: ViewName };

const ROUTES: Record<string, RouteConfig> = {
  public: { requiredRole: "public", view: "public" },
  product: { requiredRole: "public", view: "public" },
  cart: { requiredRole: "public", view: "public" },
  checkout: { requiredRole: "public", view: "public" },
  "thank-you": { requiredRole: "user", view: "user" },
  dashboard: { requiredRole: "user", view: "user" },
  orders: { requiredRole: "user", view: "user" },
  admin: { requiredRole: "admin", view: "admin" },
  "admin/orders": { requiredRole: "admin", view: "admin" },
  "admin/analytics": { requiredRole: "admin", view: "admin" },
  "admin/products": { requiredRole: "admin", view: "admin" },
  "admin/reviews": { requiredRole: "admin", view: "admin" },
};

export default async function EcommerceMigrationApp({ slug = [] }: { slug?: string[] }) {
  const route = slug.join("/") || "public";
  const routeKey = slug.length === 2 && slug[0] === "product" && slug[1]
    ? "product"
    : slug.length === 2 && slug[0] === "thank-you" && slug[1]
      ? "thank-you"
      : route;
  const routeConfig = ROUTES[routeKey];
  if (!routeConfig) notFound();

  const user: AuthUser | null = await auth.getCurrentUser();
  const hasAccess = auth.hasAccess(user?.role, routeConfig.requiredRole);
  if (!hasAccess) notFound();

  if (routeConfig.view === "public" && route === "public") return <StorefrontView />;
  if (routeConfig.view === "public" && routeKey === "product") return <ProductDetailsView productId={slug[1]} />;
  if (route === "cart") return <CartView />;
  if (route === "checkout") return <CheckoutView />;
  if (routeKey === "thank-you") return <ThankYouView orderId={slug[1]} />;
  if (route === "dashboard") return <CustomerDashboardView />;
  if (route === "orders") return <CustomerOrdersView />;
  if (route === "admin") return <AdminDashboardView />;
  if (route === "admin/orders") return <AdminOrdersView />;
  if (route === "admin/products") return <AdminProductsView />;
  if (route === "admin/reviews") return <AdminReviewsView />;
  if (route === "admin/analytics") return <AdminAnalyticsView />;

  return notFound();
}
