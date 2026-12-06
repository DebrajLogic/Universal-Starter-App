# Branch Activity

**Latest Branch:** [`fix/platform-hardening`](https://github.com/DebrajLogic/Universal-Starter-App/tree/fix/platform-hardening)  
**Last reviewed:** 6 December 2026  
**Branches tracked:** 20

This file is the branch index for the project. It shows what each branch is for and its latest commit. The order reflects project importance and working context—not commit date.

## Current Working Branch

| Branch | Purpose | Latest commit |
|---|---|---|
| [`fix/platform-hardening`](https://github.com/DebrajLogic/Universal-Starter-App/tree/fix/platform-hardening) | Current working branch. Platform hardening: account cleanup, checkout safety, database performance, mini-app boundaries, route states and tests. | 6 Dec 2026 — `test(appwrite): cover transaction operation limit` |
| [`feat/guitar-simulator`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feat/guitar-simulator) | Base branch for platform hardening. Branch created from commit `cbc1b78fc1798b158db70cb1c2ad2d1088bfb8a8`. Guitar simulator, audio engine, amp and pickup tuning. | 5 Dec 2026 — `docs: keep branch tracking in dedicated guide` |

## Feature Work

| Priority | Branch | Purpose | Latest commit |
|---:|---|---|---|
| 1 | [`feature/visual-nextjs-architecture-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/visual-nextjs-architecture-whiteboard) | Architecture whiteboard, wire validation, Content Library structure and ESLint import boundaries. | 4 Dec 2026 — `Update lockfile for ESLint boundaries` |
| 2 | [`feature/resource-hub`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/resource-hub) | Resource Hub editor, collections, favorites, search, tags, trash, inbox and notes. | 4 Dec 2026 — `Move active block highlight into drag gutter` |
| 3 | [`feature/universal-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/universal-whiteboard) | Whiteboard canvas, board navigation and folder structure. | 2 Dec 2026 — `chore(whiteboard): document canvas and board navigation folders` |
| 4 | [`feature/control-center-settings-list-rows`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-settings-list-rows) | Control Center settings rows, provider availability and mini-app shortcuts. | 2 Dec 2026 — `Fix database availability status for unsupported adapters` |
| 5 | [`feature/control-center-layout-polish`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-layout-polish) | Control Center layout, provider cards and mini-app presentation. | 2 Dec 2026 — `Polish Control Center provider and mini-app layouts` |
| 6 | [`feature/control-center-component-labels`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-component-labels) | Component label inspector setting in Control Center. | 2 Dec 2026 — `Add Components Labels switch to Control Center` |
| 7 | [`feature/super-admin-dashboard-installed-apps`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/super-admin-dashboard-installed-apps) | Super Admin cards for registered mini-apps. | 2 Dec 2026 — `Support cards for every registered mini-app` |
| 8 | [`feature/dashboard-lab`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/dashboard-lab) | Dashboard Lab metrics, including request counts and graphs for each database. | 1 Dec 2026 — `Restore per-database request usage metrics` |
| 9 | [`feature/database-provider-studio`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/database-provider-studio) | Database usage baselines, storage tracking and scan efficiency. | 1 Dec 2026 — `fix: treat completed usage baselines as a no-op` |
| 10 | [`feature/ecommerce-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/ecommerce-mini-app) | Ecommerce storefront, product catalog, cart, checkout, orders and admin tools. | 29 Nov 2026 — `Use dedicated shopping cart feature hook` |
| 11 | [`feature/content-library-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/content-library-mini-app) | Content Library access rules, admin statistics and navigation. | 29 Nov 2026 — `Guard admin statistics while keeping navigation visible` |
| 12 | [`feature/provider-control-center`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/provider-control-center) | Provider Control Center and session-loading behavior. | 28 Nov 2026 — `Add session-check loading indicator` |

## Refactoring and Experiments

| Branch | Purpose | Latest commit |
|---|---|---|
| [`refactor/ecommerce-server-views`](https://github.com/DebrajLogic/Universal-Starter-App/tree/refactor/ecommerce-server-views) | Ecommerce server-view structure and shared dashboard guidance. | 1 Dec 2026 — `docs: correct shared dashboard usage guide` |
| [`chore/format-super-admin-dashboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/chore/format-super-admin-dashboard) | Compact database provider cards and migration UI formatting. | 1 Dec 2026 — `Redesign database cards as compact control panels` |
| [`test/database-provider-card-layout`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-layout) | Test branch for database provider card layout. | 2 Dec 2026 — `Keep shared content surface props type-safe` |
| [`test/database-provider-card-redesign`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-redesign) | Test branch for provider card redesign and safety behavior. | 1 Dec 2026 — `Keep test and power button safety rules unchanged` |

## Backup and Baseline Branches

| Branch | Purpose | Latest commit |
|---|---|---|
| [`backup/feature-dashboard-lab-before-recovery-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/feature-dashboard-lab-before-recovery-2026-12-01) | Recovery snapshot taken before Dashboard Lab restoration work. | 1 Dec 2026 — `Block super admin route prerender for session check` |
| [`backup/format-super-admin-dashboard-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/format-super-admin-dashboard-2026-12-01) | Recovery snapshot of the Super Admin dashboard formatting work. | 1 Dec 2026 — `Format migration status component` |
| [`main`](https://github.com/DebrajLogic/Universal-Starter-App/tree/main) | Older baseline. Check the current working branch before using it as a starting point. | 3 Dec 2026 — `fix(whiteboard): pass prepared wire graph to store` |


## Platform Hardening Notes

- All implementation work stays on `fix/platform-hardening`; the base
  `feat/guitar-simulator` branch remains unchanged.
- Account deletion now runs registered mini-app cleanup and checks session
  expiry before deletion.
- Checkout uses atomic stock, order, and cart changes in Local JSON and
  Appwrite. Appwrite transactions are capped at 100 staged operations for the
  safe Free-plan limit. MongoDB is intentionally untouched because it is not
  configured. A provider without atomic support fails safely instead of risking
  overselling.
- Database settings resolve in one read. Local JSON reads use atomic snapshots.
  Request history appends to its event log, and size updates batch together.
- Mini-app boundaries now use the `@/MainApp` public entry. Ecommerce and
  Resource Hub view orchestration lives under `/views`. Whiteboard's tightly
  coupled canvas engines and Content Library's content editor/data modules are
  recorded as explicit feature groups.
- Dynamic mini-app and Control Center routes have loading and error states.
  Guitar's MIDI editor has an isolated error boundary and playback timers clean
  up on unmount.
- Added platform guardrail tests and a GitHub Actions quality workflow.
  The workflow checks architecture, TypeScript, and the new test suite.

## Working Rules

- Start from the latest working branch shown at the top—not automatically from `main`.
- Pull that branch before making changes.
- Keep this file updated when the working branch changes or branch activity materially changes.
- Keep branch purpose short and factual. Do not treat a newer commit date as proof that a branch is the main working branch.
