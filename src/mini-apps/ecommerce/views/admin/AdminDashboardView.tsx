// Keep the original admin workspace intact during the architecture migration.
// The legacy controller already owns the proven Products / Orders / Reviews /
// Analytics tabs and their matching controls. Reuse it instead of redesigning it.
import EcommerceController from "../../../src/controllers/EcommerceController";
import { EcommerceBreadcrumbs } from "../../shared/components/EcommerceBreadcrumbs";

export function AdminDashboardView({ slug = [] }: { slug?: string[] }) {
  return <><div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"><EcommerceBreadcrumbs slug={slug} /></div><EcommerceController routeKey="admin" /></>;
}
