import { auth } from "@/MainApp/server";
import { getProductReviewContext } from "../../features/reviews/reviews.queries";
import { getProductById } from "../../features/products/products.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { ProductDetailsClient } from "../../features/products/components/ProductDetailsClient";

export async function ProductDetailsView({ productId, slug = [] }: { productId: string; slug?: string[] }) {
  const [user, reviewContext, product] = await Promise.all([
    auth.getCurrentUser(),
    getProductReviewContext(productId),
    getProductById(productId),
  ]);
  return <EcommerceShell slug={slug} activeTitle={product?.name}><ProductDetailsClient productId={productId} reviews={reviewContext.reviews} eligibleOrderId={reviewContext.eligibleOrderId} ownReview={reviewContext.ownReview} userId={user?.id ?? null} customerName={user?.name || user?.email || "Customer"}/></EcommerceShell>;
}
