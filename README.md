# Universal Starter App

**Latest Branch:** [`feat/guitar-simulator`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feat/guitar-simulator)

A modular Next.js platform for building mini-apps with shared authentication, database access, storage, themes and UI.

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
- Organize each mini-app around `views/`, `features/` and `shared/`.
- Views assemble features; they do not own data logic.
- Mini-apps import their own files freely.
- Shared project code must come through `@/MainApp`.
- Keep shared code independent and features isolated.
- Add loading and error states to dynamic routes.

## Project Links

- [Branch activity and all branches](./BRANCH-ACTIVITY.md)
- [UI gallery](./docs/previews/ui-pages.html)
- [Architecture diagram](./docs/previews/architecture-flow.svg)
- [Ecommerce database call tree](./src/mini-apps/ecommerce/README.md)
