// ============================================================================
// PRODUCT DETAILS PAGE
// Route: /ecommerce/product/:id
// ============================================================================
import EcommerceClient from '../../../../../app/EcommerceClient';

export default function ProductDetailsPage({ params }: { params: { id: string } }) {
  return <EcommerceClient slug={['product', params.id]} routeKey="product" />;
}
