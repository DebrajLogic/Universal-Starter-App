// ============================================================================
// E-COMMERCE MINI-APP ENTRY
// Owns route matching and loads pages from its internal src/app tree.
// ============================================================================
import { notFound } from 'next/navigation';
import EcommerceRootLayout from './src/app/layout';
import PublicLayout from './src/app/(public)/layout';
import CustomerLayout from './src/app/(user)/layout';
import AdminLayout from './src/app/(admin)/layout';
import { ECOMMERCE_PAGE_MAP } from './src/app/route-map';

type EcommerceRouteKey = 'home' | 'product' | 'cart' | 'checkout' | 'thank-you' | 'orders' | 'dashboard' | 'admin';
type EcommerceRoute = { key: EcommerceRouteKey; matches: (slug: string[]) => boolean };
// ============================================================================
// ROUTE TABLE — Add a route here and create its page module inside src/app.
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
 const Page = ECOMMERCE_PAGE_MAP[route.key];
 const page = <Page slug={route.key === 'dashboard' ? slug.slice(1) : undefined} productId={route.key === 'product' ? slug[1] : undefined} />;
 const zonedPage = route.key === 'admin' ? <AdminLayout>{page}</AdminLayout> : route.key === 'dashboard' || route.key === 'orders' ? <CustomerLayout>{page}</CustomerLayout> : <PublicLayout>{page}</PublicLayout>;
 return <EcommerceRootLayout>{zonedPage}</EcommerceRootLayout>;
}
