import { auth } from "@/MainApp/server";
import { getProductById } from "../../features/products/products.queries";
import { getProductReviewContext } from "../../features/reviews/reviews.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { ProductDetailsClient } from "../../features/products/components/ProductDetailsClient";

export async function ProductDetailsView({ productId }: { productId: string }) {
  const user = await auth.getCurrentUser();
  const reviewContext = await getProductReviewContext(productId);
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "Product" }]}><ProductDetailsClient productId={productId} reviews={reviewContext.reviews} eligibleOrderId={reviewContext.eligibleOrderId} ownReview={reviewContext.ownReview} userId={user?.id ?? null} customerName={user?.name || user?.email || "Customer"}/></EcommerceShell>;
}
