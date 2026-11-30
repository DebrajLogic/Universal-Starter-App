import { DashboardLabPlayground } from "@/MainApp/shared/components/dashboard-lab/DashboardLabPlayground";
import { AdminProductsClient } from "../../features/products/components/AdminProductsClient";
import { AdminOrdersClient } from "../../features/orders/components/AdminOrdersClient";
import { AdminReviewsClient } from "../../features/reviews/components/AdminReviewsClient";
import { getProductCategories, getEcommercePrompts } from "../../features/catalog/catalog.queries";
import { getDashboardLabData } from "../../features/dashboard-lab/dashboard-lab.queries";

export async function DashboardLabView({
  isSuperAdmin = false,
  basePath = "/ecommerce/admin/lab",
}: {
  isSuperAdmin?: boolean;
  basePath?: string;
}) {
  const [data, categories, prompts] = await Promise.all([
    getDashboardLabData(),
    getProductCategories(),
    getEcommercePrompts(),
  ]);

  return (
    <DashboardLabPlayground
      data={data}
      isSuperAdmin={isSuperAdmin}
      basePath={basePath}
      productsContent={
        <AdminProductsClient
          initialProducts={data.adminProducts}
          initialCategories={categories}
          initialPrompts={prompts}
        />
      }
      ordersContent={<AdminOrdersClient initialOrders={data.adminOrders} />}
      reviewsContent={
        <AdminReviewsClient
          initialReviews={data.adminReviews}
          products={data.adminProducts}
        />
      }
    />
  );
}
