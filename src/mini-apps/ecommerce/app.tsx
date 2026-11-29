// ============================================================================
// E-COMMERCE MINI-APP
// Owns the route map for /ecommerce and delegates each screen to its app UI.
// Keep route names here. Keep data access in queries.ts/actions.ts and shared
// capabilities behind @/MainApp.
// ============================================================================
import { notFound } from 'next/navigation';
import EcommerceClient from './components/EcommerceClient';

type EcommerceRouteKey = 'home' | 'product' | 'cart' | 'checkout' | 'thank-you' | 'orders' | 'dashboard' | 'admin';
type EcommerceRoute = { key: EcommerceRouteKey; matches: (slug: string[]) => boolean };

// ============================================================================
// E-COMMERCE ROUTES
// Add route matching here instead of scattering URL rules across MainApp.
// ============================================================================
export const ECOMMERCE_ROUTES: EcommerceRoute[] = [
  { key: 'home', matches: slug => slug.length === 0 },
  { key: 'product', matches: slug => slug.length === 2 && slug[0] === 'product' && Boolean(slug[1]) },
  { key: 'cart', matches: slug => slug.length === 1 && slug[0] === 'cart' },
  { key: 'checkout', matches: slug => slug.length === 1 && slug[0] === 'checkout' },
  { key: 'thank-you', matches: slug => slug.length === 1 && slug[0] === 'thank-you' },
  { key: 'orders', matches: slug => slug.length === 1 && slug[0] === 'orders' },
  { key: 'dashboard', matches: slug => slug[0] === 'dashboard' && (slug.length === 1 || (slug.length === 2 && ['settings', 'notifications'].includes(slug[1]))) },
  { key: 'admin', matches: slug => slug.length === 1 && slug[0] === 'admin' },
];

export default function EcommerceApp({ slug = [] }: { slug?: string[] }) {
  const route = ECOMMERCE_ROUTES.find(candidate => candidate.matches(slug));
  if (!route) notFound();
  return <EcommerceClient slug={slug} routeKey={route.key} />;
}
