'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Boxes, CheckCircle2, CirclePause, Database, Settings2 } from 'lucide-react';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { getMiniAppRuntimeSettings, updateMiniAppRuntimeSettings } from '@/MainApp/data/provider.actions';

type DatabaseProvider = 'local-json' | 'appwrite' | 'mongodb';
type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: 'local_session' };

export function MainAppDashboard({ initialSettings }: { initialSettings: Record<string, MiniAppSetting> }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');

  useEffect(() => { setSettings(initialSettings); }, [initialSettings]);

  async function refreshMiniAppSettings() {
    const result = await getMiniAppRuntimeSettings();
    if (result.ok) setSettings(result.settings);
  }

  function announceMiniAppSettingsChange() {
    window.dispatchEvent(new Event('usa-mini-app-settings-change'));
    try { window.localStorage.setItem('usa-mini-app-settings-updated', String(Date.now())); } catch { /* storage may be blocked */ }
  }

  useEffect(() => {
    const handleSettingsChange = () => { void refreshMiniAppSettings(); };
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'usa-mini-app-settings-updated') void refreshMiniAppSettings();
    };
    window.addEventListener('usa-mini-app-settings-change', handleSettingsChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('usa-mini-app-settings-change', handleSettingsChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  async function updateApp(appId: string, patch: Partial<MiniAppSetting>) {
    setBusy(current => ({ ...current, [appId]: true }));
    setNotice('');
    try {
      const result = await updateMiniAppRuntimeSettings(appId, patch);
      if (!result.ok) throw new Error(result.error);
      setSettings(current => ({ ...current, [appId]: result.settings }));
      announceMiniAppSettingsChange();
      setNotice(MINI_APP_SWITCHES[appId].name + ' settings saved.');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this mini-app.');
    } finally {
      setBusy(current => ({ ...current, [appId]: false }));
    }
  }

  const entries = Object.entries(MINI_APP_SWITCHES);
  const enabledCount = entries.filter(([id]) => settings[id]?.enabled ?? false).length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">MainApp control panel</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-color_4">Application dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">Manage each mini-app, its runtime status, and its database connection from one place.</p>
        </div>
        <Link href="/control-center/data-manager" className="inline-flex items-center gap-2 rounded-xl border border-color_3 px-4 py-2.5 text-sm font-semibold text-color_4 transition hover:border-color_6 hover:bg-color_2">
          <Database size={16}/> Data manager <ArrowUpRight size={15}/>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-color_3 bg-color_2 p-4">
          <p className="text-xs text-color_5">Installed mini-apps</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{entries.length}</p>
        </div>
        <div className="rounded-2xl border border-color_3 bg-color_2 p-4">
          <p className="text-xs text-color_5">Enabled and available</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{enabledCount}</p>
        </div>
        <div className="rounded-2xl border border-color_3 bg-color_2 p-4">
          <p className="text-xs text-color_5">Paused</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{entries.length - enabledCount}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Mini-app management</h2><p className="mt-1 text-xs text-color_5">Change app status and runtime settings without opening each app.</p></div>
        <span className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-medium text-color_5">{enabledCount} of {entries.length} enabled</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {entries.map(([id, app]) => {
          const setting = settings[id] ?? { enabled: app.enabled, database: 'local-json' as const, auth: 'local_session' as const };
          const isBusy = !!busy[id];
          const appHref = id === 'content_library' ? '/content_library' : '/' + id;
          return (
            <article key={id} className="overflow-hidden rounded-2xl border border-color_3 bg-color_2">
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_1 text-color_6"><Boxes size={20}/></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold">{app.name}</h3>
                      <span className={'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ' + (setting.enabled ? 'border-emerald-500/30 text-emerald-600' : 'border-color_3 text-color_5')}>
                        {setting.enabled ? <CheckCircle2 size={11}/> : <CirclePause size={11}/>}
                        {setting.enabled ? 'Enabled' : 'Paused'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-color_5">{app.description}</p>
                    <p className="mt-2 font-mono text-[10px] text-color_5">/{id}</p>
                  </div>
                  <button type="button" role="switch" aria-checked={setting.enabled}
                    aria-label={'Turn ' + app.name + (setting.enabled ? ' off' : ' on')}
                    disabled={isBusy}
                    onClick={() => void updateApp(id, { enabled: !setting.enabled })}
                    className={'relative h-7 w-12 shrink-0 rounded-full border transition disabled:cursor-wait disabled:opacity-50 ' + (setting.enabled ? 'border-emerald-600 bg-emerald-600' : 'border-color_3 bg-color_3')}>
                    <span className={'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ' + (setting.enabled ? 'left-[25px]' : 'left-0.5')}/>
                  </button>
                </div>

                <div className="mt-5 grid gap-3 border-t border-color_3 pt-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-color_5"><Database size={12}/> Database provider</span>
                    <select value={setting.database} disabled={isBusy}
                      onChange={event => void updateApp(id, { database: event.target.value as DatabaseProvider })}
                      className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs text-color_4 disabled:opacity-50">
                      <option value="local-json">Local JSON</option>
                      <option value="appwrite">Appwrite</option>
                      <option value="mongodb">MongoDB</option>
                    </select>
                  </label>
                  <div>
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-color_5"><Settings2 size={12}/> Authentication</span>
                    <div className="rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs text-color_5">Local session · Active</div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-color_3 px-5 py-3">
                <Link href={'/control-center/apps/' + id} className="inline-flex items-center gap-1.5 text-xs font-semibold text-color_5 transition hover:text-color_4">
                  <Settings2 size={14}/> App overview
                </Link>
                {setting.enabled ? (
                  <Link href={appHref} className="inline-flex items-center gap-1.5 rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90">
                    Open mini-app <ArrowUpRight size={14}/>
                  </Link>
                ) : (
                  <span className="rounded-lg border border-color_3 px-3 py-2 text-xs font-medium text-color_5">Enable to launch</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {notice && <p role="status" className="rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs text-color_5">{notice}</p>}
    </section>
  );
}
