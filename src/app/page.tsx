import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { MainAppDashboard } from './MainAppDashboard';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { providerSettings } from '@/MainApp/data/provider-settings';
import { localJsonAuth } from '@/MainApp/data/local-auth';
import { Header } from '@/shared/layout/Header';
import { Footer } from '@/shared/layout/Footer';
import { MiniAppChromeProvider } from '@/MainApp/shared/components/MiniAppChromeProvider';

async function HomePageContent() {
  await connection();
  const [activeProviders, currentUser] = await Promise.all([providerSettings.get(), localJsonAuth.getCurrentUser()]);
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const defaults = Object.fromEntries(Object.entries(MINI_APP_SWITCHES).map(([id, app]) => [id, {
    enabled: app.enabled, database: activeProviders.database, auth: "local_session" as const,
  }]));
  const miniApps = await providerSettings.getMiniApps(defaults);
  const activeApps = Object.entries(MINI_APP_SWITCHES).filter(([id]) => miniApps[id]?.enabled);

  return (
    <MiniAppChromeProvider appId="mainapp">
      <div className={isAdmin ? "flex h-dvh flex-col overflow-hidden bg-color_1 text-color_4" : "flex min-h-screen flex-col bg-color_1 text-color_4"}>
        <Header brandName="Universal Starter App" />
        <main className={isAdmin ? "mx-auto min-h-0 w-full max-w-screen-2xl flex-1 overflow-hidden px-4 py-4 sm:px-6 lg:px-8" : "mx-auto w-full max-w-screen-2xl flex-1 px-4 py-8 sm:px-6 lg:px-8"}>
        {isAdmin ? <MainAppDashboard initialSettings={miniApps} isSuperAdmin={isSuperAdmin} /> : <>
          <h1 className="text-3xl font-bold tracking-tight text-color_4">Active Mini-Apps</h1>
          <p className="mt-2 text-color_5">Select an enabled mini-app to open it.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {activeApps.map(([key, app]) => (
              <Link key={key} href={key === "content_library" ? "/content_library" : `/${key}`} className="group rounded-2xl border border-color_3 bg-color_2 p-6 transition hover:border-color_6 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-color_4">{app.name}</h2><span className="rounded-full border border-emerald-500/30 px-2.5 py-1 text-[10px] font-semibold text-emerald-600">Enabled</span></div>
                <p className="mt-2 text-sm leading-6 text-color_5">{app.description}</p>
                <span className="mt-5 inline-block text-xs font-semibold text-color_6 group-hover:underline">Launch mini-app →</span>
              </Link>
            ))}
          </div>
        </>}
        </main>
        <Footer />
      </div>
    </MiniAppChromeProvider>
  );
}


// Keep request-time provider and session reads behind Suspense so the home route can stream.
export default function HomePage() {
  return (
    <Suspense fallback={
      <main className="mx-auto flex min-h-screen w-full max-w-screen-2xl items-center justify-center px-4 text-sm text-color_5">
        Loading workspace...
      </main>
    }>
      <HomePageContent />
    </Suspense>
  );
}
