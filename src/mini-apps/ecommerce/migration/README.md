# Ecommerce migration

The migration lives in this folder and remains isolated from the current working Ecommerce app.

## Migration order

1. Rebuild reusable leaf components.
2. Combine them into feature-level components.
3. Move feature data reads and writes into server queries and actions.
4. Migrate each page into a Server Component view, adding Client Components only for interaction.
5. Wire routes after the matching views are ready.
6. Test the full customer and admin flows.
7. Only after all routes pass, connect this entry to the mini-app registry.
8. Remove old Ecommerce code only after the new app is live and verified.

## Safety rules

- Keep the current Ecommerce files unchanged during migration.
- Do not import legacy screens into this folder as a shortcut.
- Re-check permissions and data ownership inside every server action and query.
- Load only the data each view needs.
- Keep browser state and event handlers inside Client Components.
- Do not remove old routes or controllers until the new version passes local testing.

## Progress

- Storefront, product details, and cart have isolated migration views.
- Checkout, thank-you, customer orders, customer overview, admin dashboard, admin products, admin orders, admin reviews, and admin analytics now have migration views.
- Product, cart, checkout, order, review, catalog, and analytics features have migration queries/actions or shared types.
- The migration entry is still not registered in MainApp.
- The legacy Ecommerce files remain untouched.
