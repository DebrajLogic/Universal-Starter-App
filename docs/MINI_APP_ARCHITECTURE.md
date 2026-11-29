# Mini-app architecture

Every mini-app lives under `src/mini-apps/` and acts like a small app inside MainApp. It owns its routes, pages, components, data logic, and app-specific styles. It uses MainApp for shared capabilities and never imports a provider adapter, auth provider, or notification implementation.

## Public imports

Use these entry points:

```ts
import { auth, db, notifications, registerAccountCleanup } from '@/MainApp';
```

Do not import from provider or implementation paths such as:

- `@/DB/db/db_services/*`
- `@/DB/db/db_switch`
- `@/AUTH/auth/auth_services/*`
- `@/AUTH/auth/auth_switch`
- `@/shared/notifications/notifications`

`@/MainApp` is the single front door for mini-app capabilities. The Control Center can change the provider behind it without changing mini-app code.

## Database

```ts
const rows = await db.getAll<MyRecord>('my_collection');
const row = await db.getById<MyRecord>('my_collection', id);
const created = await db.insert('my_collection', { title: 'Hello' });
await db.update('my_collection', created.id, { title: 'Updated' });
await db.remove('my_collection', created.id);
```

The active adapter must implement `DbContract`. Keep collection names and app-specific record types inside the mini-app.

## Authentication

```ts
const user = await auth.getCurrentUser();
await auth.signUp(name, email, password);
await auth.signIn(email, password);
await auth.changePassword(currentPassword, newPassword);
await auth.signOut();
await auth.deleteAccount();
```

Shared login and registration live in `src/AUTH/components/AuthForm.tsx`. Reuse the public component barrel for account flows:

```tsx
import { AccountSecurity, AuthSignOutButton } from '@/AUTH/components';
```

`AccountSecurity` handles password changes and account deletion. `AuthSignOutButton` handles sign-out and redirect.

### Register app data cleanup

Each mini-app owns its own records. Register a cleanup callback in that mini-app's cleanup module. Then add one import for that module to `src/AUTH/account_cleanup_bootstrap.ts`. AUTH loads this manifest when an account is deleted, so cleanup runs for every registered mini-app, not only the mini-app currently open:

```ts
registerAccountCleanup('my-mini-app', async user => {
  const records = await db.getAll<MyRecord>('my_records');
  for (const record of records.filter(item => item.user_id === user.id)) {
    await db.remove('my_records', record.id);
  }
});
```

The shared `auth.deleteAccount()` flow loads the cleanup manifest, runs every registered callback, and only then deletes the auth account. The shared notifications service registers its own cleanup, so mini-apps only delete the records they own. If cleanup fails, account deletion stops and reports the error so the user is not signed out before cleanup finishes.

The current LocalStorage adapter has no transaction support. If one cleanup step succeeds and a later step fails, some app data may already be deleted. Production adapters should add a durable server-side deletion workflow.

## Notifications

```ts
await notifications.create({
  user_id: user.id,
  title: 'Booking confirmed',
  message: 'Your booking is confirmed.',
});

const inbox = await notifications.getForUser(user.id);
await notifications.markRead(notificationId);
await notifications.remove(notificationId);
await notifications.deleteForUser(user.id);
```

Notifications use the shared database capability internally. Mini-apps do not need to know where notification records are stored.

## E-Commerce is the reference mini-app

The app entry file owns route matching. The Next.js catch-all route only selects the mini-app; it does not know the mini-app's internal pages. This keeps URL rules close to the app that owns them.

E-Commerce is the working example for new mini-apps:

- `src/mini-apps/ecommerce/app.tsx` — owns the E-Commerce route map.
- `src/mini-apps/ecommerce/app/EcommerceClient.tsx` — coordinates screen state and feature UI.
- `src/mini-apps/ecommerce/data/queries.ts` — reads through `@/MainApp`.
- `src/mini-apps/ecommerce/data/actions.ts` — writes through `@/MainApp`.
- `src/mini-apps/ecommerce/data/types.ts` — defines E-Commerce records.
- `src/mini-apps/ecommerce/components/` — reusable E-Commerce UI, grouped by feature.
- `src/mini-apps/ecommerce/account_cleanup.ts` — registers E-Commerce-owned data cleanup.
- Shared account screens and actions live under `src/AUTH`.

Copy the folder shape and shared-capability boundary, not the business rules. A booking app should create booking records; it should not copy E-Commerce product or order logic.

## Runtime limits

The current LocalStorage database and Local Session authentication are browser-local development providers. They are not secure multi-user production services. Never store secrets in LocalStorage. Server-backed providers must be called through safe server-side boundaries, and production account deletion must use a trusted server-side workflow.
