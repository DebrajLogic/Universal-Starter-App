import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowUpRight, Database } from 'lucide-react';
import { MainAppDashboard } from './MainAppDashboard';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { providerSettings } from '@/MainApp/data/provider-settings';
import { localJsonAuth } from '@/MainApp/data/local-auth';
import { Header } from '@/shared/layout/Header';
import { Footer } from '@/shared/layout/Footer';

export default async function HomePage() {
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
    <div className="flex min-h-screen flex-col bg-color_1 text-color_4">
      <Header brandName="Universal Starter App" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        <div className="mb-8 flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1 text-color_7">Active DB: {activeProviders.database}</span>
          <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1 text-color_6">Active Auth: {activeProviders.auth}</span>
        </div>
        {isSuperAdmin && <section className="mb-8 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 text-color_6"><Database size={20}/></span><div><p className="text-[10px] font-semibold uppercase tracking-widest text-color_6">Level 1 · super_admin</p><h2 className="mt-1 text-lg font-bold">Database Migration & Sync</h2><p className="mt-1 max-w-xl text-sm text-color_5">Transfer collections between Local JSON, Appwrite and MongoDB. Verify every target before clearing a source.</p></div></div>
            <Link href="/control-center/database-migration" className="inline-flex items-center gap-2 rounded-xl bg-color_6 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">Open Migration Studio <ArrowUpRight size={16}/></Link>
          </div>
        </section>}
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
  );
}
