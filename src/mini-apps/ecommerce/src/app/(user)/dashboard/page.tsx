// ============================================================================
// CUSTOMER DASHBOARD PAGE
// Route: /ecommerce/dashboard
// ============================================================================
import EcommerceClient from '../../../../app/EcommerceClient';

export default function CustomerDashboardPage({ slug = [] }: { slug?: string[] }) {
  return <EcommerceClient slug={['dashboard', ...slug]} routeKey="dashboard" />;
}
