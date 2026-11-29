# Ecommerce UI Component & Page Gallery

This document contains the same HTML/CSS gallery as [the browser-ready preview](./ui-pages.html).

> Open `ui-pages.html` for the full rendered gallery. The `<style>` block below is kept in this Markdown source so the design tokens, component classes, and page composition remain inspectable and reusable. GitHub sanitizes style blocks in Markdown rendering, so the standalone HTML file is the reliable visual view.

## Source files used

- `src/app/globals.css` — base color tokens and global styles.
- `src/shared/themes/presets/theme_3.ts` — active Atelier light/dark palette.
- `src/mini-apps/ecommerce/migration/features/storefront/components/StorefrontPresentation.tsx`
- `src/mini-apps/ecommerce/migration/features/catalog/components/ProductArt.tsx`
- `src/mini-apps/ecommerce/migration/features/catalog/components/ProductPrice.tsx`
- `src/mini-apps/ecommerce/migration/features/products/components/ProductStockBadge.tsx`
- `src/mini-apps/ecommerce/migration/shared/components/MetricCard.tsx`
- `src/mini-apps/ecommerce/migration/features/orders/components/OrderStatus.tsx`
- `src/mini-apps/ecommerce/migration/features/reviews/components/ReviewCard.tsx`
- `src/mini-apps/ecommerce/migration/features/reviews/components/StarRating.tsx`

## Component inventory

| Component | Source |
|---|---|
| `ProductArt` | `features/catalog/components/ProductArt.tsx` |
| `ProductPrice` | `features/catalog/components/ProductPrice.tsx` |
| `ProductStockBadge` | `features/products/components/ProductStockBadge.tsx` |
| `MetricCard` | `shared/components/MetricCard.tsx` |
| `StatusPill` / `OrderProgress` | `features/orders/components/OrderStatus.tsx` |
| `ReviewCard` | `features/reviews/components/ReviewCard.tsx` |
| `StarRating` | `features/reviews/components/StarRating.tsx` |
| `CustomerOrderCard` | `features/orders/components/CustomerOrderCard.tsx` |

## Page inventory

### Public
- `StorefrontView` — hero, new arrivals, best sellers, collection filters and product grid.
- `ProductDetailsView` — product gallery, details, cart controls, review list and review composer.
- `CartView` — cart lines, quantity controls and order summary.
- `CheckoutView` — delivery form, demo payment notice and checkout summary.
- `ThankYouView` — confirmation panel, order number, total, status and next actions.

### Customer
- `CustomerDashboardView` — account navigation, metrics, recent orders, notifications and settings.
- `CustomerOrdersView` — order list, expandable order details and inline review composer.

### Admin
- `AdminDashboardView` — legacy admin workspace controller and its tabs.
- `AdminProductsView` — product editor, bulk import, prompt library and catalog rows.
- `AdminOrdersView` — order filters and order management list.
- `AdminReviewsView` — review filters and review moderation cards.
- `AdminAnalyticsView` — metrics, best sellers, category revenue and status breakdown.

## CSS source

The standalone gallery starts with this style block and then lays out each component and page in HTML. Use `ui-pages.html` as the canonical rendered reference.
