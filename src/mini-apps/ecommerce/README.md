# Ecommerce Mini-App

This README tracks the Ecommerce mini-app's database reads, writes, and data-refresh rules.

## 1. Data loading model

Ecommerce uses a shared React state provider for the product catalog and shopping cart.

When a user first enters the mini-app:

```text
src/app/[mini_app]/layout.tsx
|
+-- getActiveProducts()
|   +-- DB READ: ecom_products
|       +-- Keep active products
|
+-- getCartLines()
    +-- Resolve signed-in or guest cart identity
    +-- DB READ: ecom_carts
        +-- Load this visitor's cart

             |
             v

EcommerceStateProvider
+-- products: shared React state
+-- cart: shared React state
+-- cartCount: derived from cart state
```

The layout stays mounted while the user moves between Ecommerce routes. This avoids loading the full catalog and cart again on every child-page navigation.

Page-specific Server Components still run their own feature queries when their route renders. The shared layout is not a real-time subscription.

## 2. Database reads by page

### Public pages

| Page | Query / function | Database reads |
|---|---|---|
| Storefront `/ecommerce` | `getStorefrontSignals()` | `ecom_orders`, `ecom_reviews` |
| Storefront shared catalog | Mini-app layout: `getActiveProducts()` | `ecom_products` (when the mini-app layout loads) |
| Product details `/ecommerce/product/[id]` | `getProductReviewContext()` | `ecom_reviews`; signed-in users also read `ecom_orders` |
| Cart `/ecommerce/cart` | Shared provider state | No page-specific DB read |
| Checkout `/ecommerce/checkout` | Auth check | No cart/product DB read until the customer places the order |
| Thank-you `/ecommerce/thank-you/[id]` | `getCustomerOrderById()` | `ecom_orders` by ID |

### Customer pages

| Page | Query / function | Database reads |
|---|---|---|
| Customer dashboard `/ecommerce/dashboard` | `getCustomerOrders()` | `ecom_orders` |
| Customer dashboard notifications | `notifications.getForUser()` | Notification storage through the notification service |
| Customer order history `/ecommerce/orders` | `getCustomerOrders()` | `ecom_orders` |

### Admin pages

| Page | Query / function | Database reads |
|---|---|---|
| Admin dashboard `/ecommerce/admin` | Legacy `EcommerceController.loadData()` | `ecom_products`, `ecom_orders`, `ecom_reviews` |
| Admin dashboard startup | `readEcommercePrompts()` | `ecom_ai_prompts` |
| Admin dashboard startup | `readEcommerceCollection("ecom_categories")` | `ecom_categories` |
| Admin products `/ecommerce/admin/products` | `getAdminProducts()` | `ecom_products` |
| Admin products | `getProductCategories()` | `ecom_categories` |
| Admin products | `getEcommercePrompts()` | `ecom_ai_prompts` |
| Admin orders `/ecommerce/admin/orders` | `getAdminOrders()` | `ecom_orders` |
| Admin reviews `/ecommerce/admin/reviews` | `getAdminReviews()` | `ecom_reviews`, `ecom_products` |
| Admin analytics `/ecommerce/admin/analytics` | `getStoreAnalytics()` | `ecom_orders`, `ecom_products` |

The legacy admin dashboard is still the original controller so its proven UI remains unchanged. Its session cache used to skip reads after the first load. It now reloads products, orders, and reviews whenever the admin route is opened. This makes a newly placed order visible when the admin returns to the dashboard.

## 3. Background reads and writes

### Cart save

Cart clicks update React state first. After a short debounce, `saveCart()` persists the cart.

```text
Add item / change quantity / remove item
|
+-- Update shared React state immediately
|
+-- Wait 450ms
|
+-- saveCart()
    +-- Resolve cart owner on the server
    +-- DB READ: ecom_carts
    +-- DB UPDATE: ecom_carts (existing cart)
       OR DB INSERT: ecom_carts (new cart)
    +-- DB DELETE: ecom_carts (duplicate carts, if any)
```

Cart saving does not read products or check stock. Checkout is the authority for current price and stock.

### Place order

When the customer submits checkout:

1. Verify the signed-in customer and delivery details.
2. DB READ: `ecom_carts`.
3. DB READ: `ecom_products`.
4. Validate product availability, current price, and stock.
5. DB UPDATE: `ecom_products` to reduce stock.
6. DB INSERT: `ecom_orders`.
7. DB DELETE: `ecom_carts` for the customer's cart.
8. Send an order notification.
9. Revalidate the relevant Ecommerce routes.

If order creation fails after stock changes, the action attempts to restore the previous stock.

### Other writes

| Action | Database operations |
|---|---|
| Create product | INSERT `ecom_products` |
| Update product | UPDATE `ecom_products` |
| Delete product | DELETE `ecom_products` |
| Create category | READ + INSERT `ecom_categories` |
| Create / update / delete saved prompt | INSERT / UPDATE / DELETE `ecom_ai_prompts` |
| Update order status | READ by ID + UPDATE `ecom_orders` |
| Delete order | DELETE `ecom_orders` |
| Create review | READ `ecom_orders` + `ecom_reviews`, then INSERT `ecom_reviews` |
| Update review | READ by ID + UPDATE `ecom_reviews` |
| Change review visibility | UPDATE `ecom_reviews` |

## 4. Collection index

| Collection | Used by |
|---|---|
| `ecom_products` | Shared catalog, admin products, admin reviews, analytics, checkout, product management |
| `ecom_carts` | Shared cart loading, background cart save, checkout |
| `ecom_orders` | Storefront signals, product review eligibility, customer orders, admin orders, analytics, checkout, review creation |
| `ecom_reviews` | Storefront, product details, admin reviews, review creation and moderation |
| `ecom_categories` | Admin dashboard, admin products, category creation |
| `ecom_ai_prompts` | Admin dashboard, admin products, saved prompt management |

## 5. Freshness rules

- **When a route is opened:** its Server Component runs the queries listed above. The admin dashboard now refreshes its legacy data on each entry.
- **When a customer changes the cart:** React state updates immediately; the database save runs in the background.
- **When an order is placed:** the server reads current products and cart data before writing the order and stock changes.
- **When admin data changes:** write actions call `revalidatePath()` for the related routes.
- **While a page stays open:** there is no continuous polling or live database subscription. A page-entry refresh is different from live updates. Live updates would need a separate polling, realtime, or subscription feature.
- **Shared catalog and cart:** these are intentionally loaded by the mini-app layout and kept in shared state for that mounted mini-app session. They are not re-read just because the user moves to another child route.

## 6. Architecture locations

- Route entry: `src/mini-apps/ecommerce/index.tsx`
- Route resolver: `src/mini-apps/ecommerce/migration/index.tsx`
- Shared data bootstrap: `src/app/[mini_app]/layout.tsx`
- Shared client state: `src/mini-apps/ecommerce/migration/shared/components/EcommerceStateProvider.tsx`
- Feature reads: `src/mini-apps/ecommerce/migration/features/*/*.queries.ts`
- Feature writes: `src/mini-apps/ecommerce/migration/features/*/*.actions.ts`
- Legacy admin controller: `src/mini-apps/ecommerce/src/controllers/EcommerceController.tsx`

All database access goes through the MainApp database adapter. The mini-app does not connect directly to Local JSON, MongoDB, or Appwrite.
