// ============================================================================
// CUSTOMER DASHBOARD PAGE — /ecommerce/dashboard
// ============================================================================
import EcommerceClient from '@/mini-apps/ecommerce/src/controllers/EcommerceController';
import type { EcommercePageProps } from '../../page-types';
export default function CustomerDashboardPage({ slug = [] }: EcommercePageProps) { return <EcommerceClient slug={['dashboard', ...slug]} routeKey="dashboard" />; }
