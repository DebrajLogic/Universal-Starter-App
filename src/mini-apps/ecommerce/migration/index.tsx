// ============================================================================
// ECOMMERCE — NEW SERVER ENTRY (MIGRATION SCAFFOLD)
// Mirrors the Content Library entry pattern.
// This file is deliberately isolated and is not registered by MainApp.
// ============================================================================

import { notFound } from "next/navigation";
import { auth } from "@/MainApp/server";
import type { AuthUser } from "@/MainApp/server";

type RequiredRole = "public" | "user" | "admin";
type ViewName = "public" | "user" | "admin";

type RouteConfig = {
  requiredRole: RequiredRole;
  view: ViewName;
};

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

// TODO: Add route-specific data loading and render the matching view as each
// page is migrated. Keep this entry disconnected until the migration is ready.
export default async function EcommerceMigrationApp({
  slug = [],
}: {
  slug?: string[];
}) {
  const route = slug.join("/") || "public";
  const routeConfig = ROUTES[route];
  if (!routeConfig) notFound();

  const user: AuthUser | null = await auth.getCurrentUser();
  const hasAccess = auth.hasAccess(user?.role, routeConfig.requiredRole);

  return (
    <main className="mx-auto w-full max-w-7xl p-6">
      <h1 className="text-2xl font-semibold">Ecommerce migration scaffold</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Route: {route} · View: {routeConfig.view} · Access: {hasAccess ? "granted" : "restricted"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Signed in: {user ? "yes" : "no"}
      </p>
    </main>
  );
}
