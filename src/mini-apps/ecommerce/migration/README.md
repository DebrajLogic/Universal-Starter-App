# Ecommerce migration

The new Ecommerce entry lives at `src/mini-apps/ecommerce/index.tsx`. The mini-app registry generator selects this entry before the legacy `app.tsx` file. The generated registry is also updated to point at the new entry. The old implementation remains in place as a rollback copy until local testing passes.

## Migrated routes

- Public: storefront, product details, cart, checkout, thank-you.
- Customer: overview, order history, notifications, settings.
- Admin: dashboard, products, orders, reviews, analytics.

## Migrated features

- Product catalog reads, product create/edit/delete, stock, visibility, categories, multiple image URLs, bulk JSON import, and saved AI prompts.
- Cart reads and writes with owner checks, stock checks, and duplicate-cart cleanup.
- Checkout with server-side price and stock checks, order creation, cart cleanup, stock rollback on failure, and order notification.
- Customer order history, order status display, and links back to products for verified-purchase reviews.
- Review create/edit and admin visibility moderation.
- Admin order status changes and deletion.
- Delivered-order revenue, units, category revenue, best sellers, and status counts.
- Customer account overview, notifications, account security, and theme studio.
- Ecommerce account cleanup remains registered when the new entry loads.

## Architecture rules

- Views are Server Components. Browser state and event handlers live in Client Components.
- Feature reads live in feature query files. Writes live in feature server actions.
- Server actions re-check roles, ownership, stock, and input values.
- The mini-app uses MainApp auth, database, notifications, and theme capabilities.
- Legacy Ecommerce source files remain untouched for rollback.

## Verification still required

Run the project locally after pulling the branch. Check the public purchase flow, customer account routes, and each admin action with both a customer and an admin account. Do not delete the legacy files until those checks pass.
