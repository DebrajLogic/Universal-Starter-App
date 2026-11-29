# Ecommerce migration scaffold

This folder is a safe, isolated copy of the Content Library mini-app architecture.

It is intentionally not connected to the mini-app registry. The current Ecommerce entry point, route tree, controller, screens, hooks, and data modules remain in place.

## Migration order

1. Move the storefront into `views/public/StorefrontView.tsx`.
2. Move product details, cart, checkout, and thank-you pages into their matching public views.
3. Move customer dashboard and order pages into `views/user/`.
4. Move admin pages into `views/admin/`.
5. Move data access into feature-level queries and actions.
6. Add shared shell/components and targeted Suspense boundaries.
7. Verify every route and action.
8. Only then replace the old entry point and remove the legacy route tree.

Do not import legacy screens into this scaffold as a shortcut. Copy and adapt one page at a time, then verify it before moving on.
