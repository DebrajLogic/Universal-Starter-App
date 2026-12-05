# Universal Starter App

**Latest Branch:** [`feat/guitar-simulator`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feat/guitar-simulator)

A modular Next.js platform for building mini-apps with shared authentication, database access, storage, themes and UI.

## Branches

Listed by current project importance and active work—not just commit date.

1. **[`feat/guitar-simulator`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feat/guitar-simulator)** — Latest branch; guitar simulator and audio engine.
2. **[`feature/visual-nextjs-architecture-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/visual-nextjs-architecture-whiteboard)** — Architecture guardrails, import boundaries and whiteboard engine.
3. **[`feature/resource-hub`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/resource-hub)** — Resource Hub screens, editor and content tools.
4. **[`feature/universal-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/universal-whiteboard)** — Whiteboard structure and navigation.
5. **[`feature/control-center-settings-list-rows`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-settings-list-rows)** — Control Center settings and provider status.
6. **[`feature/control-center-layout-polish`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-layout-polish)** — Control Center layout and provider cards.
7. **[`feature/control-center-component-labels`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-component-labels)** — Component label inspector switch.
8. **[`feature/super-admin-dashboard-installed-apps`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/super-admin-dashboard-installed-apps)** — Registered mini-app cards in Super Admin.
9. **[`feature/dashboard-lab`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/dashboard-lab)** — Per-database request graphs and usage metrics.
10. **[`feature/database-provider-studio`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/database-provider-studio)** — Database usage baselines and storage tracking.
11. **[`chore/format-super-admin-dashboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/chore/format-super-admin-dashboard)** — Database provider card and migration UI redesign.
12. **[`feature/ecommerce-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/ecommerce-mini-app)** — Storefront, cart, checkout, orders and admin features.
13. **[`refactor/ecommerce-server-views`](https://github.com/DebrajLogic/Universal-Starter-App/tree/refactor/ecommerce-server-views)** — Ecommerce server-view structure.
14. **[`feature/content-library-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/content-library-mini-app)** — Content Library access and navigation work.
15. **[`feature/provider-control-center`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/provider-control-center)** — Provider Control Center and session loading.
16. **[`test/database-provider-card-layout`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-layout)** — Provider card layout experiment.
17. **[`test/database-provider-card-redesign`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-redesign)** — Provider card redesign experiment.
18. **[`backup/feature-dashboard-lab-before-recovery-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/feature-dashboard-lab-before-recovery-2026-12-01)** — Dashboard recovery snapshot.
19. **[`backup/format-super-admin-dashboard-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/format-super-admin-dashboard-2026-12-01)** — Super Admin formatting recovery snapshot.
20. **[`main`](https://github.com/DebrajLogic/Universal-Starter-App/tree/main)** — Older baseline; check the active feature branch before using it as a starting point.

## Project Structure

```text
src/
├── app/          # Next.js routes and layouts
├── MainApp/      # Shared platform API and capabilities
├── mini-apps/    # Independent mini-apps
├── shared/       # App-wide shared UI and utilities
├── DB/           # Database provider layer
└── AUTH/         # Authentication provider layer
docs/             # Project previews and documentation
```

## Core Rules

- Mini-apps own their screens and business features.
- Keep each mini-app organized around `views/`, `features/` and `shared/`.
- A view assembles features; it does not own their data logic.
- Mini-apps import their own files freely.
- Shared project code must come through `@/MainApp`.
- Do not import another mini-app's private files or provider internals.
- Keep shared code independent and features isolated.
- Add loading and error states to dynamic routes.

## Useful Links

- [UI gallery](./docs/previews/ui-pages.html)
- [Architecture diagram](./docs/previews/architecture-flow.svg)
- [Ecommerce database call tree](./src/mini-apps/ecommerce/README.md)
