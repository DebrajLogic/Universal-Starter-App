import type { ComponentType } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getMiniApp } from '@/mini-apps/registry';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { providerSettings } from '@/MainApp/data/provider-settings';

type MiniAppComponent = ComponentType<{ slug?: string[] }>;

export default async function MiniAppCatchAllPage({
  params,
}: {
  params: Promise<{ mini_app: string; slug?: string[] }>;
}) {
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
  return <AppComponent slug={slug} />;
}
