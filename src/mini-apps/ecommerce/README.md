# Ecommerce Mini-App

Ecommerce follows the MainApp mini-app structure. Its entry point is `app.tsx`; the generated registry loads it when the app route is opened.

## Structure

- `app.tsx` — route matching and role checks
- `features/<domain>/` — domain schemas, queries, actions, and feature components
- `shared/` — shared Ecommerce UI, state, formatting, and account cleanup
- `views/` — page-level compositions for public, customer, and admin routes

## Runtime validation

Zod schemas live beside their domain types:

- `features/products/products.types.ts`
- `features/cart/cart.types.ts`
- `features/checkout/checkout.types.ts`
- `features/orders/orders.types.ts`
- `features/reviews/reviews.types.ts`
- `features/catalog/catalog.types.ts`

Actions validate incoming data with `.safeParse()`. Queries validate database rows before returning them to views. Normalizers handle common Local JSON, MongoDB, and Appwrite differences such as `_id`, `$id`, Date values, stringified arrays, and null optional arrays.

All database access goes through the MainApp adapter. Ecommerce does not connect directly to Local JSON, MongoDB, or Appwrite.

## Account cleanup

`shared/account-cleanup.ts` registers Ecommerce-owned record cleanup with MainApp. The host loads it through `src/AUTH/account_cleanup_bootstrap.ts` before account deletion.

## Registry

The mini-app registry generator uses `index.tsx` when a mini-app has one; otherwise it uses `app.tsx`. Ecommerce uses `app.tsx`.
