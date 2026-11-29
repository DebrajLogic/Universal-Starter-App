import { auth } from "@/MainApp/server";
import { getProductById } from "../../features/products/products.queries";
import { getProductReviewContext } from "../../features/reviews/reviews.queries";
import { getCartLines } from "../../features/cart/cart.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { ProductDetailsClient } from "../../features/products/components/ProductDetailsClient";

export async function ProductDetailsView({ productId }: { productId: string }) {
  const user = await auth.getCurrentUser();
  const [product, reviewContext, initialCart] = await Promise.all([
    getProductById(productId), getProductReviewContext(productId), getCartLines(),
  ]);
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: product?.name || "Product" }]}><ProductDetailsClient product={product} reviews={reviewContext.reviews} eligibleOrderId={reviewContext.eligibleOrderId} ownReview={reviewContext.ownReview} userId={user?.id ?? null} customerName={user?.name || user?.email || "Customer"} initialCart={initialCart}/></EcommerceShell>;
}
