// ============================================================================
// E-COMMERCE INTERNAL ROUTE MAP
// This mini-app keeps a Next.js-style route tree under src/app. Because all
// mini-apps share MainApp's one real Next.js router, MainApp resolves the URL
// and this map loads the matching mini-app page component.
// ============================================================================
import StorefrontPage from './(public)/page';
import ProductDetailsPage from './(public)/product/[id]/page';
import CartPage from './(public)/cart/page';
import CheckoutPage from './(public)/checkout/page';
import ThankYouPage from './(public)/thank-you/page';
import CustomerDashboardPage from './(user)/dashboard/page';
import CustomerOrdersPage from './(user)/orders/page';
import AdminOverviewPage from './(admin)/admin/page';

export const ECOMMERCE_PAGE_MAP = {
  home: StorefrontPage,
  product: ProductDetailsPage,
  cart: CartPage,
  checkout: CheckoutPage,
  'thank-you': ThankYouPage,
  dashboard: CustomerDashboardPage,
  orders: CustomerOrdersPage,
  admin: AdminOverviewPage,
} as const;
