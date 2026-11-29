// ============================================================================
// MAINAPP MINI-APP ROUTE RESOLVER
// This is the only host route for installed mini-apps.
// MainApp looks up the requested app without importing its folder directly.
// ============================================================================

import type { ComponentType } from 'react';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getMiniApp } from '@/mini-apps/registry';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';

type MiniAppComponent = ComponentType<{ slug?: string[] }>;

async function MiniAppResolver({
  params,
}: {
  params: Promise<{ mini_app: string; slug?: string[] }>;
}) {
  const { mini_app, slug = [] } = await params;
  const config = MINI_APP_SWITCHES[mini_app];
  const AppComponent = getMiniApp(mini_app) as MiniAppComponent | null;

  if (!AppComponent || config?.enabled === false) {
    notFound();
  }

  return <AppComponent slug={slug} />;
}

export default function MiniAppCatchAllPage({
  params,
}: {
  params: Promise<{ mini_app: string; slug?: string[] }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-color_1" />}>
      <MiniAppResolver params={params} />
    </Suspense>
  );
}
