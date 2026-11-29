import { getAdminReviews } from "../../features/reviews/reviews.queries";
import { AdminReviewsClient } from "../../features/reviews/components/AdminReviewsClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function AdminReviewsView() {
  const { reviews, products } = await getAdminReviews();
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "Admin dashboard", href: "/ecommerce/admin" }, { label: "Reviews" }]}><AdminReviewsClient initialReviews={reviews} products={products} /></EcommerceShell>;
}
