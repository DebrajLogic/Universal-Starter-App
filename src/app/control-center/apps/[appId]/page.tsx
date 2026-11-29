import { notFound } from 'next/navigation';
import { MiniAppDetails } from '@/shared/control-center/MiniAppDetails';
import { getMiniAppOverview } from '@/shared/control-center/mini_app_registry';

export default async function MiniAppOverviewPage({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = await params;
  if (!getMiniAppOverview(appId)) notFound();
  return <MiniAppDetails appId={appId} />;
}
