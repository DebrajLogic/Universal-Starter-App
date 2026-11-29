// ============================================================================
// MAINAPP MINI-APP ROUTE RESOLVER
// Selects an enabled mini-app, then hands the remaining URL path to its app.tsx.
// Each mini-app owns its own route map and page behavior.
// ============================================================================
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import EcommerceApp from '@/mini-apps/ecommerce/app';
import BlogApp from '@/mini-apps/blog/app';
import SaasApp from '@/mini-apps/saas/app';
import ContentLibraryApp from '@/mini-apps/content-library/app';

type MiniAppComponent = React.ComponentType<{ slug?: string[] }>;

// ============================================================================
// MINI-APP COMPONENT MAP
// Register the app here and in MINI_APP_SWITCHES to make it routable.
// ============================================================================
const MINI_APP_COMPONENTS: Record<string, MiniAppComponent> = {
  ecommerce: EcommerceApp,
  blog: BlogApp,
  saas: SaasApp,
  content_library: ContentLibraryApp,
};

async function MiniAppResolver({ params }: { params: Promise<{ mini_app: string; slug?: string[] }> }) {
  const { mini_app, slug } = await params;
  const config = MINI_APP_SWITCHES[mini_app];
  const AppComponent = MINI_APP_COMPONENTS[mini_app];
  if (!config || !config.enabled || !AppComponent) notFound();
  return <AppComponent slug={slug} />;
}

export default function MiniAppCatchAllPage({ params }: { params: Promise<{ mini_app: string; slug?: string[] }> }) {
  return <Suspense fallback={<div className="min-h-screen bg-color_1" />}><MiniAppResolver params={params} /></Suspense>;
}
