# Universal Starter App

A modular Next.js app built around one shared platform and plug-in mini-apps.

The goal is simple: build a new product without rebuilding authentication, data access, storage, theme support, and common UI every time.

## See the UI before you build

Open **Control Center → choose Ecommerce → Overview → UI & Component Preview**.

Inside the preview, switch between **Component previews** and **Full page previews · 12 views**. The full-page tab shows each view composition, its real page name, and the direct components it imports with source paths.

The live showcase renders real components with mock data:
- MainApp: `ActionButton`, `Skeleton`, `Breadcrumbs`, and live theme-token swatches.
- Ecommerce: product artwork, price, stock badge, metric card, order status, and review card.
- Content Library: the current article card.

The showcase is read-only. Its sample data lives in component memory. It does not call mini-app database actions or change real records.

> The Content Library currently has no `BookmarkButton` component. The showcase displays the real `ContentCard` instead of drawing a fake bookmark control.

## Visual previews

### Full component and page gallery

Open the [Ecommerce UI gallery](./docs/previews/ui-pages.html) to see:
- Real component names and source file paths beside each preview.
- Component examples for product artwork, price, stock, metrics, order status, ratings, and reviews.
- Full page compositions for all public, customer, and admin Ecommerce views.
- Mock product, order, customer, and review data.

The companion [Markdown source](./docs/previews/ui-pages.md) contains the CSS `<style>` block and HTML markup. GitHub strips style blocks from rendered Markdown, so use the HTML file for the styled view.

**Accuracy note:** The gallery is a source-informed static recreation, not a screenshot captured from the running app. It follows the real component markup, Tailwind class patterns, page structure, and Atelier theme tokens. The Admin Dashboard is marked as an approximation because it renders the legacy controller.

### Architecture flow

![Architecture flow](./docs/previews/architecture-flow.svg)

---

## Master Hexagonal Architecture

The architecture below is the project blueprint: the App Router handles URLs, mini-apps own business features, and MainApp exposes stable ports backed by replaceable adapters.

```text
universal-starter-app/
├── .env.local                         # Private provider keys (gitignored)
├── data/                              # Local JSON database and auth files
├── public/uploads/                    # Local file storage
└── src/
    ├── app/                           # Next.js URL routing only
    │   ├── layout.tsx                 # Root shell, theme, global layout
    │   ├── page.tsx                   # MainApp launcher
    │   ├── (auth)/                    # Host login and register
    │   ├── dashboard/                 # Host account settings
    │   └── [mini_app]/[[...slug]]/    # Dynamic mini-app route
    │
    ├── MainApp/                       # Hexagonal core and shared platform
    │   ├── index.ts                   # Client-safe public API
    │   ├── server.ts                  # Server-only public API
    │   ├── config.ts                  # Provider switchboard
    │   ├── ports/                     # Contracts only
    │   │   ├── db.port.ts
    │   │   ├── auth.port.ts
    │   │   ├── storage.port.ts
    │   │   └── services.port.ts
    │   ├── adapters/                  # Replaceable provider drivers
    │   │   ├── db/
    │   │   ├── auth/
    │   │   ├── storage/
    │   │   └── services/
    │   └── shared/
    │       ├── auth.actions.ts
    │       └── components/
    │
    └── mini-apps/                     # Plug-and-play feature apps
        ├── registry.ts
        └── <mini-app-name>/
            ├── app.tsx                # Server entry and access checks
            ├── views/
            │   ├── public/
            │   ├── user/
            │   └── admin/
            ├── features/
            │   └── <domain>/
            │       ├── components/
            │       ├── <domain>.queries.ts
            │       ├── <domain>.actions.ts
            │       └── <domain>.types.ts
            └── shared/
                ├── components/
                ├── hooks/
                └── lib/
```

### How the parts connect

1. A visitor opens a URL. The App Router sends it to the matching mini-app.
2. The mini-app checks access and loads its view.
3. The view calls a feature query or action.
4. The feature uses a MainApp port, such as `DbPort` or `AuthPort`.
5. The active adapter talks to the chosen provider.
6. The result returns through the same contract.

**The key rule:** mini-apps depend on shared contracts. They do not depend on provider-specific database or auth code.

### Current repository layout

The repository is part-way through this architecture migration. The live code currently keeps the database and auth switchboards in `src/DB/` and `src/AUTH/`, while `src/MainApp/` exposes the shared client/server API. Ecommerce's migrated feature modules live in `src/mini-apps/ecommerce/migration/`.

The blueprint above describes the intended end state. Do not move provider folders just to make the tree look identical; migrate them in tested steps.

---

## Mini-app conventions

Each mini-app owns its screens and business rules.

- Put route entry and access checks in the mini-app entry point.
- Group domain UI, queries, actions, and types by feature.
- Keep database reads in server queries and writes in server actions.
- Import shared capabilities from the MainApp public API.
- Never import another mini-app's internal files.
- Never call a database adapter directly from a client component.
- Keep hooks focused on UI state. Keep data access in queries and actions.
- Prefix collection names with the mini-app name, such as `ecom_products`.
- Add account cleanup when a mini-app stores user-owned records.
- Keep mock/demo data out of real database write paths.

### Ecommerce example

```text
src/mini-apps/ecommerce/
├── migration/
│   ├── views/
│   │   ├── public/
│   │   ├── user/
│   │   └── admin/
│   ├── features/
│   │   ├── catalog/
│   │   ├── products/
│   │   ├── orders/
│   │   ├── reviews/
│   │   └── analytics/
│   └── shared/
└── README.md
```

The mini-app README documents its database call tree and page-level data flow.

---

## SERVICES FROM MAINAPP

### One shared toolbox. Less work in every mini-app.

MainApp gives mini-apps a set of ready-to-use tools. Instead of building sign-in, database access, notifications, themes, and common buttons from scratch, a mini-app can use the shared tools.

There are two places to import from:

- **`@/MainApp`** — the client-safe toolbox. Use it in client components and other browser-safe code.
- **`@/MainApp/server`** — the server toolbox. Use it in Server Components, server queries, and Server Actions. Never import it into a client component.

Think of them as two doors to the same platform. Pick the door that matches where your code runs.

### 1. The main import: `@/MainApp`

Here is the full set of named imports currently available from the main entry:

```ts
import {
  auth,
  db,
  notifications,
  services,
  notify,
  useThemeMode,
  registerAccountCleanup,
  exportLocalStorageToJson,
  stringifyLocalStorageExport,

  AuthForm,
  AuthGate,
  AccountSecurity,
  AuthSignOutButton,
  Header,
  Footer,
  ThemeStudio,
  ActionButton,
  Skeleton,
  Breadcrumbs,
} from "@/MainApp";
```

You can also import the shared types:

```ts
import type {
  AuthUser,
  BaseRecord,
  DbContract,
  AppNotification,
  LocalStorageExportEntry,
  LocalStorageJsonExport,
  LocalStorageMiniAppGroup,
  ActionButtonProps,
  BreadcrumbItem,
} from "@/MainApp";
```

### 2. Accounts and sign-in — `auth`

No need to build a new sign-in system for every mini-app. The shared `auth` object handles the common account actions.

| Function | What it does |
|---|---|
| `auth.getCurrentUser()` | Gets the signed-in user's account details. |
| `auth.signUp(name, email, password)` | Creates a new account. |
| `auth.register(name, email, password)` | Same as `signUp`. |
| `auth.signIn(email, password)` | Signs a user in. |
| `auth.login(email, password)` | Same as `signIn`. |
| `auth.signOut()` | Signs the user out. |
| `auth.logout()` | Same as `signOut`. |
| `auth.changePassword(currentPassword, newPassword)` | Changes the user's password. |
| `auth.deleteAccount()` | Deletes the signed-in user's account. |
| `auth.hasAccess(userRole, requiredRole)` | Checks whether a role meets the role level a page needs. |

The role levels are `public`, `user`, `admin`, and `super_admin`. This is a simple role-level check, not a full permission system.

### 3. Database — `db`

The client-safe `db` import gives browser-side code a shared way to work with records.

| Function | What it does |
|---|---|
| `db.getAll(collection)` | Gets every record in a collection. |
| `db.getById(collection, id)` | Finds one record by its ID. |
| `db.insert(collection, data)` | Adds a new record. |
| `db.update(collection, id, data)` | Updates an existing record. |
| `db.remove(collection, id)` | Removes a record. |
| `db.upsert(collection, record)` | Adds or replaces a record while keeping its ID. This is optional in the shared database contract. |

Example:

```ts
import { db } from "@/MainApp";

const products = await db.getAll("ecom_products");
const product = await db.getById("ecom_products", productId);
```

**A useful distinction:** this `@/MainApp` database import uses the browser-side database setup. For server-side data work, use the server import below. The project convention is to keep database reads in server queries and writes in Server Actions.

### 4. Notifications — `notifications`

Send updates to a user's notification list. The same tools work across mini-apps.

| Function | What it does |
|---|---|
| `notifications.create(data)` | Creates a notification. Pass `user_id`, `title`, and `message`. |
| `notifications.getForUser(userId)` | Gets a user's notifications. |
| `notifications.markRead(id)` | Marks a notification as read. |
| `notifications.remove(id)` | Deletes one notification. |
| `notifications.deleteForUser(userId)` | Deletes all notifications for a user. |

You can also use the same notification tools through `services.notifications`.

The `AppNotification` type describes a notification. It includes fields such as the user ID, title, message, and read date.

### 5. Quick messages — `notify`

Need to tell someone that a save worked, a payment failed, or a warning needs attention? Use the shared toast messages.

| Function | What it shows |
|---|---|
| `notify.success(message)` | A success message. |
| `notify.error(message)` | An error message. |
| `notify.warning(message)` | A warning message. |
| `notify.info(message)` | A general update. |

Example:

```ts
import { notify } from "@/MainApp";

notify.success("Product saved.");
notify.error("We couldn't save your changes.");
```

The toast plugin must be enabled for these messages to appear.

### 6. Themes — `useThemeMode` and `ThemeStudio`

Let your mini-app use the site's active theme instead of creating its own color settings.

Import `useThemeMode` inside a client component. It gives you:

| Value or function | What it does |
|---|---|
| `mode` | Shows whether the site is in light or dark mode. |
| `toggleMode()` | Switches between light and dark mode. |
| `theme` | Gives you the active theme. |
| `setTheme(name)` | Selects a theme by name. |
| `themes` | Lists the available built-in and custom themes. |
| `customThemes` | Lists the themes users have saved. |
| `saveCustomTheme(theme, replaceName?)` | Saves a custom theme. |
| `deleteCustomTheme(name)` | Removes a saved custom theme. |

`ThemeStudio` is the ready-made screen for working with themes. Both the hook and the screen use the shared ThemeProvider.

### 7. Ready-made components

MainApp also exports reusable pieces of the interface. Import them instead of rebuilding the same UI in every mini-app.

| Component | What it gives you |
|---|---|
| `AuthForm` | A shared sign-in and account form. |
| `AuthGate` | A gate for content that needs a signed-in user. |
| `AccountSecurity` | Shared account security controls. |
| `AuthSignOutButton` | A ready-made sign-out button. |
| `Header` | The shared site header. |
| `Footer` | The shared site footer. |
| `ThemeStudio` | The shared theme editor. |
| `ActionButton` | A button that handles loading while an async action runs. |
| `Skeleton` | A loading placeholder. |
| `Breadcrumbs` | A navigation trail that shows where the user is. |

### 8. Account cleanup — `registerAccountCleanup`

Does your mini-app save records that belong to a user? Register a cleanup task so those records can be handled when the user deletes their account.

```ts
import { registerAccountCleanup } from "@/MainApp";

registerAccountCleanup("ecommerce", async (user) => {
  // Remove this user's mini-app records here.
});
```

The function takes a mini-app name and a cleanup task. It returns a function that can unregister that task.

### 9. Local storage export

These two helpers collect browser LocalStorage data into a JSON export. They do not delete or change the stored values.

| Function | What it returns |
|---|---|
| `exportLocalStorageToJson()` | A structured export, grouped by mini-app, shared data, and unassigned data. |
| `stringifyLocalStorageExport()` | The same export as a formatted JSON string. |

Both functions can also take a Storage-like object, which is useful when testing.

### 10. Server-side imports: `@/MainApp/server`

When code runs on the server, use this entry instead:

```ts
import { auth, db, services } from "@/MainApp/server";
import type { AuthUser } from "@/MainApp/server";
```

This entry is server-only. Keep it out of client components.

**Server-side account tools**

The server `auth` object provides:

- `auth.getCurrentUser()`
- `auth.register(name, email, password)` or `auth.signUp(name, email, password)`
- `auth.login(email, password)` or `auth.signIn(email, password)`
- `auth.logout()` or `auth.signOut()`
- `auth.changePassword(currentPassword, newPassword)`
- `auth.deleteAccount()`
- `auth.hasAccess(userRole, requiredRole)`

**Server-side database tools**

The server `db` object provides:

- `db.getAll(collection)`
- `db.getById(collection, id)`
- `db.insert(collection, data)`
- `db.update(collection, id, data)`
- `db.remove(collection, id)`

It also supports a collection-style shortcut. Replace `products` with your collection name:

```ts
const products = await db.products.get();
const product = await db.products.getById(productId);
await db.products.create({ name: "Product A" });
await db.products.update(productId, { name: "Updated name" });
await db.products.delete(productId);
```

The server database chooses the provider for the collection. The current options are Local JSON, Appwrite, and MongoDB.

**Server-side access check**

- `services.access.hasAccess(userRole, requiredRole)` — checks whether a user's role meets the required role level.


### 11. Shared dashboard building blocks

Mini-apps can import MainApp's shared dashboard components from **`@/MainApp/ui`**. This is a separate, client-safe UI entry point. It is not the same as `@/MainApp`.

```tsx
import {
  DashboardShell,
  DashboardStatCard,
  DashboardCategoryTabs,
} from "@/MainApp/ui";

import type {
  DashboardNavigationItem,
  DashboardNavigationGroup,
  DashboardShellFeatures,
  DashboardCategoryTab,
} from "@/MainApp/ui";
```

The public UI entry exports three components and four supporting types:

| Export | What it gives you |
|---|---|
| `DashboardShell` | A responsive dashboard frame with navigation, header, content, and optional slots. |
| `DashboardStatCard` | A themed card for one key number or value. |
| `DashboardCategoryTabs` | A horizontal, scrollable set of category buttons with optional counts. |
| `DashboardNavigationItem` | The type for one navigation item. |
| `DashboardNavigationGroup` | The type for a labelled group of navigation items. |
| `DashboardShellFeatures` | The type for turning dashboard sections on or off. |
| `DashboardCategoryTab` | The type for one category tab. |

#### DashboardShell — build the frame once

Use `DashboardShell` when a mini-app needs a shared admin or workspace layout. Put the mini-app's own screens and feature components inside its children.

**Main props**

| Prop | Type | Purpose |
|---|---|---|
| `brandName` | `string` | Name shown in the sidebar. Defaults to `Workspace`. |
| `brandSubtitle` | `string` | Short line below the brand name. |
| `brandIcon` | `LucideIcon` | Brand icon. Defaults to `LayoutDashboard`. |
| `eyebrow` | `string` | Small label above the page title. |
| `title` | `string` | Main page heading. |
| `description` | `string` | Short explanation below the heading. |
| `roleLabel` | `string` | Role badge shown in the header. |
| `navGroups` | `DashboardNavigationGroup[]` | Sidebar navigation groups. |
| `activeItemId` | `string` | ID of the selected navigation item. |
| `onNavigate` | `(id: string) => void` | Handles items that switch client-side views. |
| `canAccessNavigationItem` | `(item) => boolean` | Client-side visibility check for role-based items. |
| `features` | `DashboardShellFeatures` | Turns parts of the shell on or off. |
| `wrapperClassName` | `string` | Extra classes for the outer frame. |
| `heightMode` | `"viewport" | "parent"` | Chooses the frame height behavior. |
| `children` | `ReactNode` | The mini-app's dashboard content. |

**Navigation item fields**

Each item in `navGroups` can use:

| Field | Purpose |
|---|---|
| `id` | Stable item ID. |
| `label` | Text shown in the navigation. |
| `icon` | Optional Lucide icon. |
| `href` | Optional URL. When set, the item is a Next.js link. |
| `badge` | Optional React content, such as a count. |
| `requiredRole` | Marks an item as needing an access check. |
| `visible` | Set to `false` to hide the item. |

Use `href` for a real page route. Leave it out and use `onNavigate` when the item switches a view inside the current client workspace.

When `activeItemId` is set, it controls the selected item. Without it, the shell can detect the active link from the current URL.

**Optional content slots**

| Slot | Where it appears |
|---|---|
| `sidebarTop` | Near the top of the sidebar. |
| `sidebarSlot` | Below the sidebar's top area. |
| `sidebarStatus` | Status panel in the sidebar. |
| `sidebarFooter` | Bottom area of the sidebar. |
| `profileSlot` | Header profile area. |
| `headerActions` | Header action area. |
| `statusSlot` | Strip below the main content. |
| `footerSlot` | Footer area below the main content. |

Pass React content to a slot. If a slot is not needed, leave it out.

**Feature switches**

Every feature is enabled by default except `mobileDrawer`.

| Feature | What it controls |
|---|---|
| `sidebar` | Shows or hides the sidebar. |
| `navigation` | Shows or hides navigation groups. |
| `header` | Shows or hides the header. |
| `roleBadge` | Shows or hides the role badge. |
| `sidebarTop` | Shows or hides the `sidebarTop` slot. |
| `sidebarSlot` | Shows or hides the `sidebarSlot` slot. |
| `sidebarStatus` | Shows or hides the `sidebarStatus` slot. |
| `sidebarFooter` | Shows or hides the `sidebarFooter` slot. |
| `headerActions` | Shows or hides the `headerActions` slot. |
| `profileSlot` | Shows or hides the `profileSlot` slot. |
| `statusSlot` | Shows or hides the `statusSlot` slot. |
| `footerSlot` | Shows or hides the `footerSlot` slot. |
| `mobileDrawer` | Uses a left-side slide-out navigation drawer on small screens. |

Example:

```tsx
<DashboardShell
  brandName="ShopCraft"
  brandSubtitle="Store workspace"
  eyebrow="Store management"
  title="Admin dashboard"
  description="Manage products, orders, and store performance."
  roleLabel="Store administrator"
  navGroups={[
    {
      label: "Workspace",
      items: [
        { id: "products", label: "Products", icon: Package },
        { id: "orders", label: "Orders", icon: ShoppingBag },
        { id: "account", label: "My account", href: "/ecommerce/dashboard" },
      ],
    },
  ]}
  activeItemId={activeTab}
  onNavigate={setActiveTab}
  features={{ mobileDrawer: true }}
>
  {/* Put this mini-app's dashboard content here. */}
</DashboardShell>
```

**Mobile behavior**

The shell already responds to small screens:

- With the default `mobileDrawer: false`, navigation becomes a horizontal, scrollable row on small screens and a sidebar on larger screens.
- With `mobileDrawer: true`, navigation opens in a **left-side** slide-out drawer. The drawer has a backdrop and close controls.
- The main content area scrolls inside the dashboard frame.

The shared dashboard API does **not** include a right-side drawer. The mobile navigation drawer opens from the left.

**Height behavior**

- `heightMode="viewport"` is the default. It uses the shell's built-in viewport-based height.
- `heightMode="parent"` makes the shell fill a parent that already has a constrained height. Use this when another layout owns the available height.

**Access check warning:** `requiredRole` and `canAccessNavigationItem` only control what appears in the client navigation. They do not protect a page or action. Check the user's access on the server before returning protected data or running protected actions.

The navigation and feature types are public exports. The full `DashboardShellProps` type is currently internal and is not exported.

#### DashboardStatCard — show one key value

Use this card for totals such as products, orders, revenue, or active users.

```tsx
<DashboardStatCard
  label="Products"
  value={products.length}
  icon={Package}
/>
```

Props:

- `label: string` — the name of the metric.
- `value: string | number` — the value to show.
- `icon: LucideIcon` — the icon beside the metric.

#### DashboardCategoryTabs — switch between categories

Use these tabs when a page needs a compact category filter. The row scrolls horizontally when the tabs do not fit.

```tsx
const tabs = [
  { id: "all", label: "All", count: 20 },
  { id: "active", label: "Active", count: 12 },
];

<DashboardCategoryTabs
  items={tabs}
  value={activeCategory}
  onChange={setActiveCategory}
  ariaLabel="Product status"
/>
```

Each tab has:

- `id: string`
- `label: string`
- `count?: number`

The component also accepts:

- `items` — the tab list.
- `value` — the selected tab ID.
- `onChange` — called with the selected tab ID.
- `ariaLabel?` — accessible label for the tab group.

#### How a mini-app should use the dashboard

Keep data loading and screen layout in separate places:

1. The **server view** loads the data with the mini-app's server queries.
2. The server view passes the results as props to a **client workspace**.
3. The client workspace uses `DashboardShell` for the shared frame.
4. The client workspace uses `DashboardStatCard` and `DashboardCategoryTabs` where they fit.
5. The mini-app keeps its own forms, tables, charts, and feature components inside the shell.

This keeps database work on the server and interactive state in the client.

**Server view example**

```tsx
import { getAdminProducts } from "../../features/products/products.queries";
import { AdminWorkspaceClient } from "./AdminWorkspaceClient";

export async function AdminDashboardView() {
  const products = await getAdminProducts();

  return <AdminWorkspaceClient products={products} />;
}
```

**Client workspace example**

```tsx
"use client";

import { useState } from "react";
import { Package, ShoppingBag } from "lucide-react";
import {
  DashboardShell,
  DashboardStatCard,
} from "@/MainApp/ui";

type Product = { id: string; name: string };

export function AdminWorkspaceClient({
  products,
}: {
  products: Product[];
}) {
  const [activeTab, setActiveTab] = useState("products");

  return (
    <DashboardShell
      brandName="My Mini-App"
      brandSubtitle="Admin workspace"
      title="Dashboard"
      navGroups={[
        {
          label: "Workspace",
          items: [
            { id: "products", label: "Products", icon: Package },
            { id: "orders", label: "Orders", icon: ShoppingBag },
          ],
        },
      ]}
      activeItemId={activeTab}
      onNavigate={setActiveTab}
      features={{ mobileDrawer: true }}
    >
      <DashboardStatCard
        label="Products"
        value={products.length}
        icon={Package}
      />

      {activeTab === "products" && (
        <section className="mt-6">
          {/* Render the mini-app's product management component here. */}
        </section>
      )}
    </DashboardShell>
  );
}
```

#### Existing working example: Ecommerce

Ecommerce already follows this pattern:

- `src/mini-apps/ecommerce/views/admin/AdminDashboardView.tsx` loads products, orders, analytics, categories, prompts, and reviews with server queries.
- It passes that data into `AdminWorkspaceClient`.
- `src/mini-apps/ecommerce/views/admin/AdminWorkspaceClient.tsx` imports `DashboardShell` and `DashboardStatCard` from `@/MainApp/ui`, then renders the products, orders, reviews, and analytics views inside the shared shell.

Use these files as the real project example when building another mini-app dashboard.

### A few simple rules

- Use `@/MainApp` for the main client-safe platform tools.
- Use `@/MainApp/ui` for the shared dashboard components and their public types.
- Use `@/MainApp/server` for server-side account and database work.
- Keep database reads in server queries and writes in Server Actions.
- Protect admin pages and actions on the server. A hidden navigation item is not a security check.
- Do not import provider files, database adapters, or MainApp's internal data files directly.
- If a function or component is not listed here, check the public entry files before assuming a mini-app can import it.

## Shared UI and theme tokens

The small shared primitives live in `src/MainApp/ui/` and are exported through `@/MainApp`. The dashboard components live in `src/MainApp/shared/components/` and are exported through the separate `@/MainApp/ui` entry point.

Current shared primitives:
- `ActionButton`: async loading, spinner, and disabled handling.
- `Skeleton`: theme-aware shimmer placeholder.
- `Breadcrumbs`: accessible route trail.

The app uses eight CSS color tokens. Components should use these tokens instead of hard-coded surface and text colors.

| Token | Tailwind use | Role |
|---|---|---|
| `color_1` | `bg-color_1` | Page background |
| `color_2` | `bg-color_2` | Cards and panels |
| `color_3` | `border-color_3`, `bg-color_3` | Borders and dividers |
| `color_4` | `text-color_4` | Main text |
| `color_5` | `text-color_5` | Muted text |
| `color_6` | `bg-color_6`, `text-color_6` | Main accent |
| `color_7` | `bg-color_7`, `text-color_7` | Secondary accent |
| `color_8` | `bg-color_8`, `text-color_8` | Danger state |

The active theme is selected in `src/shared/themes/theme_switch.ts`. The ThemeProvider applies the palette to CSS variables, so token-based components respond to theme and light/dark changes.

---

## Quick start

Use the project branch:

```bash
git checkout refactor/ecommerce-server-views
git pull origin refactor/ecommerce-server-views
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

For local provider setup, check the switch files in `src/DB/` and `src/AUTH/`. Only configure credentials required by the providers you turn on. Never commit `.env.local`.

## Add a mini-app

1. Create `src/mini-apps/<name>/`.
2. Add its server entry point and route map.
3. Create feature folders for each domain.
4. Add queries, actions, types, and UI components inside those features.
5. Register the mini-app in the app registry/switchboard used by the current router.
6. Add access rules and account cleanup if needed.
7. Add its data collections with a unique prefix.
8. Add a Control Center overview entry when the app should appear in the launcher.

## Project docs

- [Ecommerce database call tree](./src/mini-apps/ecommerce/README.md)
- [Ecommerce migration notes](./src/mini-apps/ecommerce/migration/README.md)
- [Master architecture preview](./docs/previews/architecture-flow.svg)
