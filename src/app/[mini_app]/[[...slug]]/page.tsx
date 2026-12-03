// Scoped Whiteboard selectors stay inert on other mini-apps and load at the route entry.
import '@/mini-apps/whiteboard/features/engines/core-engines/canvas-engine/whiteboard.css';
import { Suspense, type ComponentType } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getMiniApp } from '@/mini-apps/registry';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { providerSettings } from '@/MainApp/data/provider-settings';

type MiniAppComponent = ComponentType<{ slug?: string[] }>;
type MiniAppCatchAllPageProps = {
  params: Promise<{ mini_app: string; slug?: string[] }>;
};

// SA-MINI-APP-ROUTE-BOUNDARY — keep request-time settings reads inside Suspense.
export default function MiniAppCatchAllPage({
  params,
}: MiniAppCatchAllPageProps) {
  return (
    <Suspense
      fallback={
        <main
          data-component-id="SA-MINI-APP-ROUTE-LOADING"
          data-inspector-name="Mini-app route loading state"
          className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10 text-color_5"
          role="status"
          aria-live="polite"
        >
          Loading mini-app...
        </main>
      }
    >
      <MiniAppCatchAllContent params={params} />
    </Suspense>
  );
}

async function MiniAppCatchAllContent({
  params,
}: MiniAppCatchAllPageProps) {
  await connection();
  const { mini_app, slug = [] } = await params;
  const config = MINI_APP_SWITCHES[mini_app];
  const AppComponent = getMiniApp(mini_app) as MiniAppComponent | null;
  if (!config || !AppComponent) notFound();
  const global = await providerSettings.get();
  const settings = await providerSettings.getMiniApp(mini_app, {
    enabled: config.enabled, database: global.database, auth: "local_session",
  });
  if (!settings.enabled) notFound();
  if (!global.availableDatabases.includes(settings.database)) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10 text-color_4">
        <section className="w-full max-w-xl rounded-2xl border-2 border-red-500 bg-color_2 p-6 shadow-sm animate-pulse motion-reduce:animate-none sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red-600">Database unavailable</p>
          <h1 className="mt-2 text-2xl font-bold">This mini-app needs your attention</h1>
          <p className="mt-3 text-sm leading-6 text-color_5">
            This app is assigned to {settings.database}, but that database is turned off.
            No automatic switch has been made.
          </p>
          <p className="mt-4 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm">
            Open the Super Admin Dashboard → Database Manager → App Databases to assign an enabled database.
          </p>
        </section>
      </main>
    );
  }
  return <AppComponent slug={slug} />;
}
