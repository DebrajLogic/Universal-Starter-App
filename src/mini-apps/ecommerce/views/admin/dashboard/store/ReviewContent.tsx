import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { DashboardLabReviewsManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabReviewsManager";

export function Reviews({ data, activeSubTab }: { data: DashboardLabData; activeSubTab?: string }) {
  const visibilityFilter = activeSubTab === "reviews-visible"
    ? "visible"
    : activeSubTab === "reviews-hidden" ? "hidden" : "all";
  return <DashboardLabReviewsManager key={activeSubTab} initialReviews={data.reviews} visibilityFilter={visibilityFilter} />;
}
