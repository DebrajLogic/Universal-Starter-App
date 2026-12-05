# Branch Activity

> **Purpose:** One place to see what every branch is doing, why it exists, and where the latest work happened.

**Repository:** [DebrajLogic/Universal-Starter-App](https://github.com/DebrajLogic/Universal-Starter-App)  
**Snapshot checked:** 5 December 2026 (UTC)  
**Documentation home:** `feat/guitar-simulator`  
**Newest feature-work branch:** `feat/guitar-simulator`  
**Latest branch-head commit:** `docs: add repository branch activity overview` (this file; documentation-only)

This file is a repo-wide branch map. It is a readable summary of the branch histories and latest commit subjects—not a claim that every branch is merged, tested, or complete.

---

## At a glance

| Branch | Kind | Main area | Latest activity (UTC) |
|---|---|---|---|
| [`feat/guitar-simulator`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feat/guitar-simulator) | Feature · newest | Guitar simulator, amp and pickup sound | **Dec 5** |
| [`feature/resource-hub`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/resource-hub) | Feature | Resource Hub editor, library and interactions | Dec 4 |
| [`feature/visual-nextjs-architecture-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/visual-nextjs-architecture-whiteboard) | Feature / architecture | Whiteboard engine and Next.js architecture | Dec 4 |
| [`feature/universal-whiteboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/universal-whiteboard) | Feature | Whiteboard folders and navigation | Dec 2 |
| [`feature/control-center-settings-list-rows`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-settings-list-rows) | Feature | Control Center settings and provider status | Dec 2 |
| [`feature/control-center-layout-polish`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-layout-polish) | Feature | Control Center layout and provider cards | Dec 2 |
| [`feature/control-center-component-labels`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/control-center-component-labels) | Feature | Component labels switch | Dec 2 |
| [`feature/super-admin-dashboard-installed-apps`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/super-admin-dashboard-installed-apps) | Feature | Installed mini-app cards | Dec 2 |
| [`feature/database-provider-studio`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/database-provider-studio) | Feature | Database provider usage and storage baselines | Dec 1 |
| [`feature/dashboard-lab`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/dashboard-lab) | Feature | Per-database request metrics and graphs | Dec 1 |
| [`chore/format-super-admin-dashboard`](https://github.com/DebrajLogic/Universal-Starter-App/tree/chore/format-super-admin-dashboard) | Chore / UI | Database provider card redesign | Dec 1 |
| [`backup/format-super-admin-dashboard-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/format-super-admin-dashboard-2026-12-01) | Backup snapshot | Dashboard formatting and migration UI | Dec 1 |
| [`backup/feature-dashboard-lab-before-recovery-2026-12-01`](https://github.com/DebrajLogic/Universal-Starter-App/tree/backup/feature-dashboard-lab-before-recovery-2026-12-01) | Backup snapshot | Dashboard recovery point and mini-app drawer | Dec 1 |
| [`test/database-provider-card-layout`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-layout) | Test / experiment | Provider card layout and shared content surface | Dec 2 |
| [`test/database-provider-card-redesign`](https://github.com/DebrajLogic/Universal-Starter-App/tree/test/database-provider-card-redesign) | Test / experiment | Provider card redesign and mobile layout | Dec 1 |
| [`refactor/ecommerce-server-views`](https://github.com/DebrajLogic/Universal-Starter-App/tree/refactor/ecommerce-server-views) | Refactor | Ecommerce server-side views and shared dashboard docs | Dec 1 |
| [`feature/ecommerce-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/ecommerce-mini-app) | Feature | Ecommerce mini-app and cart feature hook | Nov 29 |
| [`feature/content-library-mini-app`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/content-library-mini-app) | Feature | Content Library access and ecommerce route loading work | Nov 29 |
| [`feature/provider-control-center`](https://github.com/DebrajLogic/Universal-Starter-App/tree/feature/provider-control-center) | Feature | Provider Control Center and session loading | Nov 28 |
| [`main`](https://github.com/DebrajLogic/Universal-Starter-App/tree/main) | Older baseline | Earlier repository baseline | Dec 3 |

---

## Branch details

### 1. `feat/guitar-simulator` — newest branch

**Latest feature commit before this documentation update:** 5 Dec 2026 — `Reduce excessive pickup treble resonance`  
**Current branch head:** `docs: add repository branch activity overview` — this documentation file

Recent work focuses on the guitar simulator's sound engine:

- Refines pickup resonance and high-frequency response.
- Tunes amp saturation and speaker voicing.
- Keeps the dry bypass signal at unity.
- Separates pick strength and velocity from master volume.
- Improves string stiffness and delay compensation so notes stay in tune.
- Adds and protects the amp bypass path.

**Use this branch for:** the latest guitar simulator work. It is the newest branch by commit date in this snapshot.

### 2. `feature/resource-hub`

**Latest commit:** 4 Dec 2026 — `Move active block highlight into drag gutter`

Recent work splits the Resource Hub into focused parts and improves its day-to-day editing flow:

- Resource editor and content tools.
- Collections, favorites, resources, search, tags and trash areas.
- Inbox, notes, library and dashboard views.
- Code editing, syntax highlighting and editor controls.
- Upload validation, saved-file linking and delete retry safety.
- Drag, selection and active-block interaction fixes.

**Use this branch for:** Resource Hub feature work.

### 3. `feature/visual-nextjs-architecture-whiteboard`

**Latest commit:** 4 Dec 2026 — `Update lockfile for ESLint boundaries`

This branch combines whiteboard development with architecture and import-boundary work:

- Whiteboard interaction and engine work.
- Wire validation and prepared graph handling.
- Engine activity and debugging panels.
- Content Library and shared-code architecture guardrails.
- ESLint rules that protect project import boundaries.

**Use this branch for:** architecture rules and the newer whiteboard implementation.

### 4. `feature/universal-whiteboard`

**Latest commit:** 2 Dec 2026 — `chore(whiteboard): document canvas and board navigation folders`

Work establishes the whiteboard's folder structure and documents its canvas and board navigation areas.

**Use this branch for:** the earlier whiteboard structure and navigation work. Compare it with the newer architecture/whiteboard branch before continuing overlapping work.

### 5. `feature/control-center-settings-list-rows`

**Latest commit:** 2 Dec 2026 — `Fix database availability status for unsupported adapters`

Work includes Control Center settings rows, provider state, connection status, mini-app shortcuts and loading behavior around the home route.

**Use this branch for:** settings and provider-status behavior in Control Center.

### 6. `feature/control-center-layout-polish`

**Latest commit:** 2 Dec 2026 — `Polish Control Center provider and mini-app layouts`

Polishes the provider and mini-app areas of the Control Center, including their layout and presentation.

**Use this branch for:** Control Center visual layout work.

### 7. `feature/control-center-component-labels`

**Latest commit:** 2 Dec 2026 — `Add Components Labels switch to Control Center`

Adds a Control Center switch for showing component labels. This supports easier inspection of named UI components.

**Use this branch for:** the component-label visibility feature.

### 8. `feature/super-admin-dashboard-installed-apps`

**Latest commit:** 2 Dec 2026 — `Support cards for every registered mini-app`

Adds support for cards representing registered mini-apps in the Super Admin dashboard.

**Use this branch for:** installed mini-app visibility in the Super Admin area.

### 9. `feature/database-provider-studio`

**Latest commit:** 1 Dec 2026 — `fix: treat completed usage baselines as a no-op`

Work focuses on database provider usage and storage tracking:

- Storage usage baselines and snapshots.
- Shared versus per-app usage.
- Avoiding unnecessary repeat scans.
- Safe handling when a usage baseline is already complete.

**Use this branch for:** database provider usage and storage-baseline work.

### 10. `feature/dashboard-lab`

**Latest commit:** 1 Dec 2026 — `Restore per-database request usage metrics`

This branch contains the request-usage dashboard work:

- Per-database request counts and graphs.
- Request success rate.
- Response-time percentiles.
- App request breakdown.
- A focused database usage view.

**Use this branch for:** the per-database request metrics and graph. Preserve this work when changing the dashboard.

### 11. `chore/format-super-admin-dashboard`

**Latest commit:** 1 Dec 2026 — `Redesign database cards as compact control panels`

The branch moves from dashboard formatting into a compact database provider card redesign:

- Database size indicators.
- Saved size estimates.
- Refresh behavior after scans.
- Compact provider cards and migration drawer polish.

**Use this branch for:** the compact database-card design work.

### 12. `backup/format-super-admin-dashboard-2026-12-01`

**Latest commit:** 1 Dec 2026 — `Format migration status component`

A backup snapshot of the Super Admin dashboard formatting and migration UI work. Its history also contains the per-database usage graph and metric restoration work.

**Use this branch for:** recovery or comparison. Do not treat a backup as the default place for new feature work.

### 13. `backup/feature-dashboard-lab-before-recovery-2026-12-01`

**Latest commit:** 1 Dec 2026 — `Block super admin route prerender for session check`

A recovery snapshot from the dashboard and Control Center work. Its history includes:

- Mini-app command-center cards and detail drawers.
- Live provider and authentication checks.
- Migration monitor and progress UI.
- Dashboard drawer behavior and route session checks.

**Use this branch for:** recovery and comparison if later dashboard changes need to be traced.

### 14. `test/database-provider-card-layout`

**Latest commit:** 2 Dec 2026 — `Keep shared content surface props type-safe`

A test branch for database provider card layout and shared content-surface behavior.

**Use this branch for:** comparing layout experiments and checking type-safe shared props.

### 15. `test/database-provider-card-redesign`

**Latest commit:** 1 Dec 2026 — `Keep test and power button safety rules unchanged`

A test branch for the database provider card redesign, including compact cards, size cylinders, scrolling and mobile layout. The commit history also contains the request-metrics restoration work.

**Use this branch for:** comparing the provider-card redesign without assuming it is the production choice.

### 16. `refactor/ecommerce-server-views`

**Latest commit:** 1 Dec 2026 — `docs: correct shared dashboard usage guide`

A refactor branch focused on separating ecommerce server views and clarifying shared dashboard usage.

**Use this branch for:** ecommerce server-view structure and related documentation.

### 17. `feature/ecommerce-mini-app`

**Latest commit:** 29 Nov 2026 — `Use dedicated shopping cart feature hook`

Work extracts ecommerce screens and behavior into clearer feature areas:

- Storefront and product details.
- Cart and checkout.
- Orders and customer account.
- Admin products, reviews and analytics.
- Dedicated cart state and hooks.

**Use this branch for:** ecommerce mini-app feature work.

### 18. `feature/content-library-mini-app`

**Latest commit:** 29 Nov 2026 — `Guard admin statistics while keeping navigation visible`

The branch name points to Content Library work. Its visible commit history also includes ecommerce route loading and cached-data work:

- Content Library admin access and navigation guards.
- Cached ecommerce data across route changes.
- Checkout, order and customer loading states.
- Keeping admin navigation visible during access checks.

**Use this branch for:** tracing the Content Library branch and its related route-loading work. Check the actual files before assuming every ecommerce change belongs to the final Content Library feature.

### 19. `feature/provider-control-center`

**Latest commit:** 28 Nov 2026 — `Add session-check loading indicator`

Adds a loading indicator while the provider Control Center checks the user session.

**Use this branch for:** the earlier provider Control Center session-loading work.

### 20. `main` — older baseline

**Latest commit:** 3 Dec 2026 — `fix(whiteboard): pass prepared wire graph to store`

Although its latest commit date is recent, its tree is much smaller than the newer feature branches inspected in this snapshot. The inspected tree had 99 entries on `main`, compared with 845 on `feat/guitar-simulator`.

**Important:** do not assume `main` contains the newest project structure or all ongoing feature work. Check the target branch before using it as a base.

---

## How the work groups together

| Work group | Related branches | What connects them |
|---|---|---|
| Guitar simulator | `feat/guitar-simulator` | One focused mini-app and its sound engine |
| Resource Hub | `feature/resource-hub` | Resource editing, library views and content tools |
| Whiteboard and architecture | `feature/universal-whiteboard`, `feature/visual-nextjs-architecture-whiteboard` | Whiteboard structure, engine and architecture rules |
| Control Center | `feature/provider-control-center`, `feature/control-center-component-labels`, `feature/control-center-layout-polish`, `feature/control-center-settings-list-rows` | Provider setup, labels, layout and settings |
| Super Admin dashboard | `feature/super-admin-dashboard-installed-apps`, `backup/feature-dashboard-lab-before-recovery-2026-12-01`, `backup/format-super-admin-dashboard-2026-12-01` | Installed apps, dashboard shell, drawers and recovery snapshots |
| Database metrics and providers | `feature/dashboard-lab`, `feature/database-provider-studio`, `chore/format-super-admin-dashboard`, `test/database-provider-card-layout`, `test/database-provider-card-redesign` | Request metrics, storage baselines and provider-card design |
| Ecommerce and Content Library | `feature/ecommerce-mini-app`, `feature/content-library-mini-app`, `refactor/ecommerce-server-views` | Mini-app screens, cached data, loading states and server-view structure |

These are **related work areas**, not proof that the branches are merged or share the same current code. Check branch comparisons before moving commits between them.

---

## Branch rules going forward

1. **Newest branch is not automatically the safest base.** Check the branch's purpose and tree before starting work.
2. **Keep this file current.** Update the branch table and its detail when a branch receives meaningful work, is renamed, is merged, or is retired.
3. **Record facts, not guesses.** Use commit dates and messages for activity. Mark merge, test and release status only after checking GitHub.
4. **Keep backups as recovery points.** Do not add ordinary feature work to backup branches.
5. **Keep experiments separate.** Test branches are for comparison until a design or change is chosen.
6. **Do not use `main` as the assumed source of truth.** Confirm the intended working branch first.

### Important note about where this file lives

This copy is stored on `feat/guitar-simulator`. Git branches are separate snapshots, so the file will not automatically appear on every other branch. If you want this overview available while working on another branch, merge or cherry-pick the documentation commit there—or keep this branch as the central documentation home.

---

## Snapshot limits

- The branch list contained **20 branches** when checked.
- The tree for `feat/guitar-simulator` was inspected recursively: **845 entries**, with no existing root-level branch activity guide.
- The activity notes summarize visible commit subjects and branch contents. They do not claim that a feature is complete, deployed, merged, or passing tests.
- Dates are shown in UTC. GitHub's branch head can move after this snapshot, so refresh this file as work continues.
