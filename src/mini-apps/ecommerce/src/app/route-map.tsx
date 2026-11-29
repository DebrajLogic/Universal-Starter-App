// ============================================================================
// E-COMMERCE INTERNAL ROUTE MAP
// MainApp resolves the outer URL. This map loads the matching page module from
// the mini-app's own App Router-style src/app tree.
// ============================================================================
import type { ComponentType } from 'react';
import type { EcommercePageProps } from './page-types';
import StorefrontPage from './(public)/page';
import ProductDetailsPage from './(public)/product/[id]/page';
import CartPage from './(public)/cart/page';
import CheckoutPage from './(public)/checkout/page';
import ThankYouPage from './(public)/thank-you/page';
import CustomerDashboardPage from './(user)/dashboard/page';
import CustomerOrdersPage from './(user)/orders/page';
import AdminOverviewPage from './(admin)/admin/page';
export const ECOMMERCE_PAGE_MAP: Record<string, ComponentType<EcommercePageProps>> = {
 home: StorefrontPage, product: ProductDetailsPage, cart: CartPage, checkout: CheckoutPage,
 'thank-you': ThankYouPage, dashboard: CustomerDashboardPage, orders: CustomerOrdersPage, admin: AdminOverviewPage,
};
