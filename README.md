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

## DATA MIGRATION

### Desktop layout specification

The Data Migration screen uses a two-column workspace. The migration controls stay on the left. The live migration monitor stays visible on the right.

![Data Migration desktop layout](./docs/previews/data-migration-layout.svg)

**Reference canvas:** 1440 × 980 px. The SVG above is the visual layout specification; the live page remains responsive and uses the active theme tokens.

| Area | Reference size | Behaviour |
|---|---:|---|
| Page content | 1344 px wide | Centered with 48 px side margins |
| Main workspace | 956 px wide | Source, destination, action, scope and slide control |
| Column gap | 24 px | Clear separation between workspace and monitor |
| Right monitor | 364 px wide | Sticky live status panel on desktop |
| Source / destination cards | 444 px / 436 px | Equal-height cards in a two-column row |
| Action selector | 900 × 76 px | Four options with one animated liquid highlight |
| Slide control | 900 × 64 px | Full-width drag-to-confirm interaction |

### Interaction rules

1. **Source:** Select one connected database.
2. **Destination:** Select one or more connected databases. The source cannot also be a destination.
3. **Action:** Choose Copy, Move, Update or Delete. The liquid highlight uses green, blue, amber or danger red.
4. **Scope:** Choose the full database or one mini-app.
5. **Execute:** Drag the handle across the full slide track. Releasing early returns it to the start. The slide replaces the extra confirmation popup.
6. **Monitor:** The right panel shows a spinner while the operation runs. It then shows a success tick or error cross, the real message, processed records and collection-level results.
7. **Delete:** The destination is hidden because Delete only acts on the source.

### Responsive behaviour

- At desktop widths, the monitor sits beside the workspace in a 2-column layout.
- On smaller screens, the workspace uses one column and the monitor becomes a collapsible panel below it.
- Database cards stack on narrow screens. The four action choices remain in one row.
- The slide control fills the available width and supports pointer, touch and keyboard input.
- Reduced-motion preferences disable the liquid selector animation.

### Implementation

The screen lives in `src/MainApp/features/super-admin/dashboard/infrastructure/database-manager/DatabaseMigrationStudio.tsx`. It reuses the existing migration inventory and managed database operation actions. The monitor displays the operation response; it does not invent a percentage or pretend the server action streams progress.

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

## HOW TO BUILD A DASHBOARD USING THE REUSABLE DASHBOARD

### Build the pages. Don't rebuild the dashboard.

We already have a reusable Dashboard component.

Think of it like a ready-made house:

- The **Dashboard** is the house.
- The **Sidebar** is the hallway.
- **Navigation Groups** are the signs that divide the hallway.
- **Navigation Items** are the doors.
- **Manager Pages** are the rooms behind those doors.

When we build another dashboard, we don't build the house again. We reuse the existing Dashboard and add the pages it needs.

This keeps dashboards consistent and makes them easier to build and maintain.

### 1. Know the three parts

#### A. The Dashboard Shell

The reusable Dashboard gives us the shared layout, including the sidebar, navigation, and main content area.

**Rule:** Reuse the existing Dashboard shell. Don't make a new sidebar or dashboard layout for every dashboard.

#### B. Navigation Groups

Navigation Groups are the labels that divide the sidebar into clear sections.

For example:

- Infrastructure
- Platform Management
- Access & Monitoring

These are group names. They help people find the right tool.

#### C. Navigation Items

Navigation Items are the clickable links inside each group.

For example:

**Infrastructure**
- Database Manager
- Authentication Manager

**Platform Management**
- Mini App Manager

**Access & Monitoring**
- Users & Roles
- System Health

When someone clicks a Navigation Item, its page appears in the main content area.

### 2. Create the folder structure first

Before writing page code, create the folders.

Give each manager its own folder. Keep its page and related files together.

Use this structure as the guide:

```text
dashboard/
├── Dashboard.tsx
├── ManagerView.tsx
├── overview/
│   └── Overview.tsx
├── infrastructure/
│   ├── database-manager/
│   │   ├── DatabaseManager.tsx
│   │   ├── DatabaseMigrationStudio.tsx
│   │   ├── database-migration.actions.ts
│   │   └── database-usage.actions.ts
│   └── authentication-manager/
│       └── AuthenticationManager.tsx
├── platform-management/
│   └── mini-app-manager/
│       └── MiniAppManager.tsx
└── access-monitoring/
    ├── users-roles/
    │   └── UsersRoles.tsx
    └── system-health/
        └── SystemHealth.tsx
```

#### What goes where?

- **Dashboard.tsx** — The entry point for this dashboard feature. It connects the dashboard to the reusable layout.
- **ManagerView.tsx** — Defines the Navigation Groups and Items, and shows the selected manager page.
- **overview/** — Holds the main Overview page.
- **infrastructure/** — Holds managers for technical systems, such as databases and authentication.
- **platform-management/** — Holds managers for platform tools and mini-apps.
- **access-monitoring/** — Holds managers for users, roles, and system health.

**One simple rule: one manager, one folder.**

If a manager needs more pages, actions, or helper files, keep them inside that manager's folder. Don't scatter its files across the dashboard.

### 3. Add a new manager in five steps

Let's add a manager called **Notification Manager**.

#### Step 1: Choose its Navigation Group

Decide which group it belongs to. For example, it could sit inside Platform Management.

If no group fits, add a new Navigation Group.

#### Step 2: Create its folder

Create a folder for it inside the right group folder:

```text
platform-management/
└── notification-manager/
```

#### Step 3: Create its main page

Add the page users will see:

```text
NotificationManager.tsx
```

#### Step 4: Connect it to the dashboard

Update the dashboard navigation setup and ManagerView:

- Add Notification Manager to the right Navigation Group.
- Connect its Navigation Item to NotificationManager.tsx.
- Make sure clicking the item opens the right page.

Keep the existing Dashboard shell. Don't build another one.

#### Step 5: Keep its extra files close

If the manager needs more pages, actions, or helper files, put them in the same folder.

For example:

```text
notification-manager/
├── NotificationManager.tsx
├── NotificationTemplates.tsx
├── notification.actions.ts
└── notification.helpers.ts
```

Now all its files are easy to find.

### 4. Build each manager page

Keep each manager page self-contained.

For example, Database Manager has its own tabs:

- Databases
- App Databases
- Data Migration
- Usage

These tabs belong to Database Manager. They are not sidebar Navigation Groups.

Keep the two jobs separate:

- **Sidebar Navigation Items** take users to another manager.
- **Manager Tabs** take users to another section inside the same manager.

A manager can have its own tabs, forms, tables, charts, buttons, modals, and actions. It should not create another dashboard shell.

### 5. Rules to follow every time

1. **Reuse the Dashboard shell.** Don't rebuild the sidebar or main layout.
2. **Give each manager its own folder.**
3. **Use Navigation Groups** to organize sidebar items.
4. **Keep manager tabs inside their manager.**
5. **Keep related files together.** Pages, actions, and helpers belong in the manager's folder.
6. **Make every page mobile-friendly.** It must work on small screens too.
7. **Protect working pages.** Add new features without changing unrelated code.
8. **Keep access checks on the server.** Hiding a sidebar item is not a security check.
9. **Keep Dashboard.tsx and ManagerView.tsx focused.** They connect the dashboard and its pages. They should not hold all the manager logic.

### 6. Dashboard checklist

Before calling a dashboard complete, check each item:

- [ ] Reuse the existing Dashboard shell.
- [ ] Create the dashboard folder structure.
- [ ] Give each manager its own folder.
- [ ] Add the right Navigation Groups.
- [ ] Add the right Navigation Items.
- [ ] Connect every item to its manager page.
- [ ] Keep each manager's tabs inside its own page.
- [ ] Keep related files inside the manager's folder.
- [ ] Check every page on a small screen.
- [ ] Check that existing managers still work.
- [ ] Keep server-side access checks in place.

### The golden rule

**Build new rooms. Don't rebuild the house.**

The reusable Dashboard handles the shared layout. Navigation Groups organize the managers. Each manager's folder holds its pages and supporting files.

Follow this process every time, and building the next dashboard becomes a clear, repeatable job.

---

## Shared UI and theme tokens

MainApp components live in `src/MainApp/ui/` and are exported through `src/MainApp/index.ts`.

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
