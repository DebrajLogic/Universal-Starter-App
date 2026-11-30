import { getAdminProducts } from "../../../../features/products/products.queries";
import { getProductCategories, getEcommercePrompts } from "../../../../features/catalog/catalog.queries";
import { getAdminOrders } from "../../../../features/orders/orders.queries";
import { getStoreAnalytics } from "../../../../features/analytics/analytics.queries";
import { getAdminReviews } from "../../../../features/reviews/reviews.queries";
import { AdminWorkspaceClient } from "./Workspace";
import { EcommerceShell } from "../../../../shared/components/EcommerceShell";

export async function Dashboard({ isSuperAdmin = false }: { slug?: string[]; isSuperAdmin?: boolean }) {
  const [products, orders, analytics, categories, prompts, reviewData] = await Promise.all([
    getAdminProducts(),
    getAdminOrders(),
    getStoreAnalytics(),
    getProductCategories(),
    getEcommercePrompts(),
    getAdminReviews(),
  ]);

  return (
    <EcommerceShell slug={["admin"]} activeTitle="Admin dashboard" showDashboardFooter>
    <AdminWorkspaceClient
      products={products}
      categories={categories}
      prompts={prompts}
      orders={orders}
      reviews={reviewData.reviews}
      reviewProducts={reviewData.products}
      analytics={analytics}
      isSuperAdmin={isSuperAdmin}
    />
    </EcommerceShell>
  );
}
