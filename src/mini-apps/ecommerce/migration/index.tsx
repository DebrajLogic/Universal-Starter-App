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

type RequiredRole = "public" | "user" | "admin";
type ViewName = "public" | "user" | "admin";
type RouteConfig = { requiredRole: RequiredRole; view: ViewName };

const ROUTES: Record<string, RouteConfig> = {
  public: { requiredRole: "public", view: "public" },
  product: { requiredRole: "public", view: "public" },
  cart: { requiredRole: "public", view: "public" },
  checkout: { requiredRole: "public", view: "public" },
  "thank-you": { requiredRole: "public", view: "public" },
  dashboard: { requiredRole: "user", view: "user" },
  orders: { requiredRole: "user", view: "user" },
  admin: { requiredRole: "admin", view: "admin" },
};

export default async function EcommerceMigrationApp({
  slug = [],
}: {
  slug?: string[];
}) {
  const route = slug.join("/") || "public";
  const routeKey = slug.length === 2 && slug[0] === "product" && slug[1] ? "product" : route;
  const routeConfig = ROUTES[routeKey];
  if (!routeConfig) notFound();

  const user: AuthUser | null = await auth.getCurrentUser();
  const hasAccess = auth.hasAccess(user?.role, routeConfig.requiredRole);

  if (routeConfig.view === "public" && route === "public") return <StorefrontView />;
  if (routeConfig.view === "public" && routeKey === "product") return <ProductDetailsView productId={slug[1]} />;
  if (routeConfig.view === "public" && route === "cart") return <CartView />;

  return (
    <main className="mx-auto w-full max-w-7xl p-6">
      <h1 className="text-2xl font-semibold">Ecommerce migration in progress</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Route: {route} · Access: {hasAccess ? "granted" : "restricted"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Signed in: {user ? "yes" : "no"}
      </p>
    </main>
  );
}
