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
