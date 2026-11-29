// ============================================================================
// PRODUCT DETAILS PAGE — /ecommerce/product/:id
// ============================================================================
import EcommerceClient from '@/mini-apps/ecommerce/src/controllers/EcommerceController';
import type { EcommercePageProps } from '../../../page-types';
export default function ProductDetailsPage({ productId }: EcommercePageProps) { return <EcommerceClient slug={['product', productId || '']} routeKey="product" />; }
