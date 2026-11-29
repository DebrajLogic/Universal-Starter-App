import { getAdminReviews } from "../../features/reviews/reviews.queries";
import { AdminReviewsClient } from "../../features/reviews/components/AdminReviewsClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function AdminReviewsView() {
  const { reviews, products } = await getAdminReviews();
  return <EcommerceShell><AdminReviewsClient initialReviews={reviews} products={products} /></EcommerceShell>;
}
