// Keep the original admin workspace intact during the architecture migration.
// The legacy controller already owns the proven Products / Orders / Reviews /
// Analytics tabs and their matching controls. Reuse it instead of redesigning it.
import EcommerceController from "../../../src/controllers/EcommerceController";

export function AdminDashboardView(_props: { slug?: string[] }) {
  return <EcommerceController routeKey="admin" />;
}
