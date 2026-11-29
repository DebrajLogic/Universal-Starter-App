'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Settings, X, Database, ShieldCheck, Trash2, LogIn, LogOut, CircleHelp,
  CheckCircle2, LoaderCircle, Palette, WifiOff, Boxes,
} from 'lucide-react';
import type { AuthUser } from '@/AUTH/auth/auth_contract';
import { auth } from '@/AUTH';
import { useThemeMode } from '@/shared/themes/ThemeProvider';
import { AUTH_PROVIDERS, DATABASE_PROVIDERS, type ProviderDefinition } from './provider_registry';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { getActiveProviderSettings, selectMainAppDatabase, selectMainAppAuth } from '@/MainApp/data/provider.actions';

type Status = 'connected' | 'connecting' | 'available' | 'offline' | 'error';
type StatusEntry = { state: Status; detail: string };
type DatabaseTestResult = { ok?: boolean; provider?: string; input?: string; failedAt?: string | null; error?: string; cleanup?: string; steps?: Array<{ step: string; status: string; note?: string; error?: { code?: number | string | null; type?: string | null; message?: string } }> };

function StatusBadge({ state: status }: StatusEntry) {
  const visualState = status === 'connected' ? 'connected' : 'offline';
  const styles = {
    connected: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    offline: 'border-zinc-500/40 bg-zinc-500/10 text-zinc-500',
  };
  return (
    <span className={'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium ' + styles[visualState]}>
      {status === 'connecting' ? <LoaderCircle size={12} className="animate-spin" /> : visualState === 'connected' ? <CheckCircle2 size={12} /> : <WifiOff size={12} />}
      {visualState === 'connected' ? 'Online' : 'Offline'}
    </span>
  );
}

function ProviderRow({ provider, status, active, error, success, onToggle, onSelect, canSelect }: {
  provider: ProviderDefinition;
  status: StatusEntry;
  active: boolean;
  error?: string;
  success?: string;
  onToggle: () => void;
  onSelect: () => void;
  canSelect: boolean;
}) {
  const selectable = canSelect && !active;
  return (
    <div
      role={selectable ? "button" : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-disabled={!selectable}
      onClick={selectable ? onSelect : undefined}
      onKeyDown={selectable ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      } : undefined}
      className={[
        "my-2 rounded-xl border px-3 py-3 transition-all",
        active
          ? "border-emerald-500/50 bg-emerald-500/[0.06] shadow-sm"
          : selectable
            ? "cursor-pointer border-color_3 hover:-translate-y-0.5 hover:border-color_6 hover:bg-color_6/[0.045] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-color_6"
            : "border-color_3",
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold">{provider.name}</p>
          <p className="text-xs text-color_5">{provider.detail}</p>
          <StatusBadge {...status} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {active && <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><i className="h-2 w-2 rounded-full bg-emerald-500" />Active</span>}
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onToggle(); }}
            disabled={status.state === "connecting" || provider.readiness === "setup"}
            className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold transition hover:border-color_6 hover:bg-color_1 disabled:opacity-50"
          >
            {status.state === "connecting" ? "Checking…" : "Test connection"}
          </button>
          {active
            ? <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">In use by everyone</span>
            : selectable
              ? <span className="text-xs font-medium text-color_5">Click card to activate</span>
              : <span className="text-xs text-color_5">{canSelect ? "Run a connection test first" : "Admin access required or provider unavailable"}</span>}
        </div>
      </div>
      {error && <div role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-700 dark:text-red-300"><b className="mr-1">Connection failed:</b>{error}</div>}
      {success && <div role="status" className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs leading-5 text-emerald-700 dark:text-emerald-300"><b className="mr-1">Success:</b>{success}</div>}
    </div>
  );
}

export function ControlCenter() {
  const router = useRouter();
  const pathname = usePathname();
  const { mode, toggleMode, theme, setTheme, themes } = useThemeMode();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [providerErrors, setProviderErrors] = useState<Record<string, string>>({});
  const [providerSuccesses, setProviderSuccesses] = useState<Record<string, string>>({});
  const [activeDatabase, setActiveDatabase] = useState<string>('local-json');
  const [activeAuth, setActiveAuth] = useState<string>('local_session');
  const [databaseTestProvider, setDatabaseTestProvider] = useState<'local-json' | 'appwrite'>('local-json');
  const [databaseTestValue, setDatabaseTestValue] = useState('MainApp database test');
  const [databaseTestBusy, setDatabaseTestBusy] = useState(false);
  const [databaseTestResult, setDatabaseTestResult] = useState<DatabaseTestResult | null>(null);
  const [databaseTestError, setDatabaseTestError] = useState('');
  const isAdmin = (user as (AuthUser & { role?: string }) | null)?.role === 'admin';
  const [showAllThemes, setShowAllThemes] = useState(false);
  const [pinnedThemes, setPinnedThemes] = useState<string[]>([theme.name, ...themes.filter(item => item.name !== theme.name).slice(0, 2).map(item => item.name)]);
  const [statuses, setStatuses] = useState<Record<string, StatusEntry>>(() => {
    const initial: Record<string, StatusEntry> = {};
    for (const provider of DATABASE_PROVIDERS) initial['db:' + provider.id] = {
      state: 'offline',
      detail: provider.statusLabel,
    };
    for (const provider of AUTH_PROVIDERS) initial['auth:' + provider.id] = {
      state: 'offline',
      detail: provider.statusLabel,
    };
    return initial;
  });

  useEffect(() => { const saved = window.localStorage.getItem('usa_pinned_themes'); if (saved) { try { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) setPinnedThemes(parsed.filter((name): name is string => typeof name === 'string' && themes.some(item => item.name === name)).slice(0, 3)); } catch { /* keep defaults */ } } }, [themes]);

  function togglePinnedTheme(name: string) { setPinnedThemes(current => { const next = current.includes(name) ? current.filter(item => item !== name) : current.length < 3 ? [...current, name] : current; window.localStorage.setItem('usa_pinned_themes', JSON.stringify(next)); return next; }); }

  async function refreshStatus() {
    let selectedDatabase = activeDatabase;
    try {
      const selected = await getActiveProviderSettings();
      if ('ok' in selected && selected.ok === false) throw new Error(selected.error);
      selectedDatabase = selected.database;
      setActiveDatabase(selected.database);
      setActiveAuth(selected.auth);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load active provider settings.');
    }
    try {
      const storage = window.localStorage;
      storage.setItem('__usa_storage_check__', 'ok');
      storage.removeItem('__usa_storage_check__');
      setStatuses(previous => ({ ...previous, 'db:localstorage': { state: 'connected', detail: 'Browser storage responded' } }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Storage access failed';
      setStatuses(previous => ({ ...previous, 'db:localstorage': { state: 'error', detail } }));
      // Provider errors are shown beside the matching provider row.
    }
    // Check every MainApp-supported database, not just the active one.
    // This lets an admin switch to any provider that reports Online.
    for (const providerId of ["local-json", "appwrite"] as const) {
      const key = "db:" + providerId;
      try {
        const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(providerId), { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || "Database connection check failed.");
        setStatuses(previous => ({ ...previous, [key]: { state: "connected", detail: "Server database responded" } }));
        setProviderErrors(previous => ({ ...previous, [key]: "" }));
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Database connection check failed.";
        setStatuses(previous => ({ ...previous, [key]: { state: "error", detail } }));
        setProviderErrors(previous => ({ ...previous, [key]: detail }));
      }
    }
    try {
      await auth.getCurrentUser();
      setStatuses(previous => ({ ...previous, 'auth:local_session': { state: 'connected', detail: 'Local auth adapter responded' } }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Auth check failed';
      setStatuses(previous => ({ ...previous, 'auth:local_session': { state: 'error', detail } }));
      // Provider errors are shown beside the matching provider row.
    }
    try { setUser(await auth.getCurrentUser()); } catch { setUser(null); }
  }

  useEffect(() => {
    void refreshStatus();
    const handleAuthChange = () => { void refreshStatus(); };
    window.addEventListener('usa-auth-change', handleAuthChange);
    return () => window.removeEventListener('usa-auth-change', handleAuthChange);
  }, []);

  async function checkProvider(kind: 'db' | 'auth', provider: ProviderDefinition) {
    const key = kind + ':' + provider.id;
    setProviderErrors(previous => ({ ...previous, [key]: '' }));
    setProviderSuccesses(previous => ({ ...previous, [key]: '' }));
    setStatuses(previous => ({ ...previous, [key]: { state: 'connecting', detail: 'Running adapter check' } }));
    if (provider.readiness === 'setup') {
      setStatuses(previous => ({ ...previous, [key]: { state: 'offline', detail: 'Adapter is not configured' } }));
      return;
    }
    try {
      if (kind === 'db' && provider.id === 'local-json' && activeDatabase === 'local-json') {
        const response = await fetch('/api/control-center/database-crud-test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ probe: 'Control Center test ' + Date.now() }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) {
          const failedStep = Array.isArray(result.steps) ? result.steps.find((step: { status?: string; error?: { message?: string } }) => step.status === 'failed') : null;
          throw new Error(failedStep?.error?.message || result.error || result.failedAt || 'Local JSON CRUD test failed.');
        }
        setStatuses(previous => ({ ...previous, [key]: { state: 'connected', detail: 'CRUD test passed' } }));
        const success = 'Database create, read, update, and delete checks passed.';
        setProviderSuccesses(previous => ({ ...previous, [key]: success }));
        window.setTimeout(() => setProviderSuccesses(previous => previous[key] === success ? { ...previous, [key]: '' } : previous), 4000);
        return;
      }
      if (kind === 'db' && provider.id !== 'localstorage') {
        const response = await fetch('/api/control-center/database-health?provider=' + encodeURIComponent(provider.id), { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Connection check failed.');
        setStatuses(previous => ({ ...previous, [key]: { state: 'connected', detail: 'Server connection check passed' } }));
        const success = 'Database connection check passed.';
        setProviderSuccesses(previous => ({ ...previous, [key]: success }));
        window.setTimeout(() => setProviderSuccesses(previous => previous[key] === success ? { ...previous, [key]: '' } : previous), 4000);
        return;
      }
      await refreshStatus();
      const success = 'Connection check passed.';
      setProviderSuccesses(previous => ({ ...previous, [key]: success }));
      window.setTimeout(() => setProviderSuccesses(previous => previous[key] === success ? { ...previous, [key]: '' } : previous), 4000);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown provider error';
      setStatuses(previous => ({ ...previous, [key]: { state: 'error', detail: 'Connection failed' } }));
      setProviderErrors(previous => ({ ...previous, [key]: detail }));
      const visibleFor = Math.min(5000, Math.max(2500, 1800 + detail.length * 18));
      window.setTimeout(() => setProviderErrors(previous => previous[key] === detail ? { ...previous, [key]: '' } : previous), visibleFor);
    }
  }

  async function runDatabaseTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDatabaseTestBusy(true);
    setDatabaseTestResult(null);
    setDatabaseTestError('');
    try {
      const response = await fetch('/api/control-center/database-crud-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: databaseTestProvider, probe: databaseTestValue.trim() }),
      });
      const result = (await response.json()) as DatabaseTestResult;
      setDatabaseTestResult(result);
      if (!response.ok && !result.failedAt) {
        setDatabaseTestError(result.error || 'The database test could not run.');
      }
    } catch (error) {
      setDatabaseTestError(error instanceof Error ? error.message : 'Could not reach the database test endpoint.');
    } finally {
      setDatabaseTestBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setMessage('');
    try {
      await auth.signOut();
      setUser(null);
      setMessage('You are signed out.');
      setIsOpen(false);
      router.replace('/login?next=' + encodeURIComponent(pathname || '/'));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-out failed.');
    } finally {
      setBusy(false);
    }
  }

  function deleteAllAppData() {
    if (!window.confirm('Delete ALL Universal Starter App data from this browser? This removes app database records, local accounts, sessions, cart and saved preferences. Other websites’ data is not touched. This cannot be undone.')) return;
    const prefixes = ['app_db_', 'usa_', 'ecom_']; const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) { const key = window.localStorage.key(i); if (key && prefixes.some(prefix => key.startsWith(prefix))) keys.push(key); }
    keys.forEach(key => window.localStorage.removeItem(key)); setMessage('Deleted ' + keys.length + ' app data item(s). Other websites’ data was left untouched.');
  }

  async function activateProvider(kind: 'db' | 'auth', provider: ProviderDefinition) {
    const key = kind + ':' + provider.id;
    setProviderErrors(previous => ({ ...previous, [key]: '' }));
    setProviderSuccesses(previous => ({ ...previous, [key]: '' }));
    try {
      if (kind === 'db') {
        const result = await selectMainAppDatabase(provider.id as 'local-json' | 'appwrite');
        if ('ok' in result && result.ok === false) throw new Error(result.error);
        setActiveDatabase(result.database);
      } else {
        const result = await selectMainAppAuth(provider.id as 'local_session');
        if ('ok' in result && result.ok === false) throw new Error(result.error);
        setActiveAuth(result.auth);
      }
      const success = provider.name + ' is now active for everyone.';
      setProviderSuccesses(previous => ({ ...previous, [key]: success }));
      router.refresh();
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Provider could not be selected.';
      setProviderErrors(previous => ({ ...previous, [key]: detail }));
    }
  }

  const renderProviders = (kind: 'db' | 'auth', providers: ProviderDefinition[]) => providers.map(provider => {
    const active = kind === 'db' ? activeDatabase === provider.id : activeAuth === provider.id;
    const supported = kind === 'db'
      ? provider.id === 'local-json' || provider.id === 'appwrite'
      : provider.id === 'local_session';
    const canSelect = isAdmin && !active && supported && statuses[kind + ':' + provider.id]?.state === 'connected';
    return <ProviderRow key={provider.id} provider={provider}
      status={statuses[kind + ':' + provider.id] ?? { state: 'offline', detail: 'No status check registered' }}
      active={active}
      canSelect={canSelect}
      error={providerErrors[kind + ':' + provider.id]}
      success={providerSuccesses[kind + ':' + provider.id]}
      onToggle={() => void checkProvider(kind, provider)}
      onSelect={() => void activateProvider(kind, provider)} />;
  });

  return (
    <>
      <button type="button" onClick={() => { setIsOpen(true); void refreshStatus(); }}
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-500 bg-slate-900 text-white shadow-2xl ring-2 ring-white/80 transition hover:scale-105 hover:bg-slate-800"
        aria-label="Open Control Center" title="Control Center"><Settings size={20} /></button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-5"
          role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setIsOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="control-center-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-color_3 bg-color_1 p-5 text-color_4 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-semibold uppercase tracking-widest text-color_6">System settings</p>
                <h2 id="control-center-title" className="mt-1 text-2xl font-bold">Control Center</h2>
                <p className="mt-1 text-sm text-color_5">Switch themes and inspect provider connections.</p></div>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-color_5 hover:bg-color_2 hover:text-color_4" aria-label="Close Control Center"><X size={20} /></button>
            </div>

            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-color_3 bg-color_2 p-4">
                <div className="mb-3 flex items-center gap-2"><Palette size={18} /><h3 className="font-semibold">Appearance</h3></div>
                <div className="flex items-center justify-between gap-3 border-b border-color_3 pb-3">
                  <div><p className="text-sm font-medium">Color mode</p><p className="text-xs text-color_5">Switch between light and dark</p></div>
                  <button type="button" onClick={toggleMode} className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold">{mode === 'dark' ? 'Dark mode' : 'Light mode'} · Switch</button>
                </div>
                <p className="mb-2 mt-3 text-xs font-medium text-color_5">Choose a theme</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(showAllThemes ? [...themes].sort((a,b) => Number(pinnedThemes.includes(b.name))-Number(pinnedThemes.includes(a.name))) : [...themes].filter(item => pinnedThemes.includes(item.name))).map(item => <div key={item.name} className="relative"><button type="button" onClick={() => setTheme(item.name)}
                    aria-pressed={theme.name === item.name}
                    className={'rounded-lg border p-3 text-left transition ' + (theme.name === item.name ? 'border-color_6 bg-color_6/10 ring-1 ring-color_6' : 'border-color_3 hover:border-color_6')}>
                    <span className="block text-sm font-semibold">{item.name}</span>
                    <span className="mt-1 block text-xs text-color_5">{theme.name === item.name ? 'Currently active' : 'Select theme'}</span>
                    <span className="mt-2 flex gap-1">{Object.values(item[mode]).slice(0, 5).map((color, index) => <i key={index} className="h-3 w-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}</span>
                  </button><button type="button" onClick={() => togglePinnedTheme(item.name)} className="absolute right-2 top-2 rounded-md border border-color_3 bg-color_1 px-2 py-1 text-[10px] font-semibold">{pinnedThemes.includes(item.name) ? 'Pinned' : 'Pin'}</button></div>)}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-color_5">Pin up to 3 favorites · {themes.length} themes available</p><button type="button" onClick={() => setShowAllThemes(value => !value)} className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold">{showAllThemes ? 'Show featured' : 'More themes'}</button></div>
              </div>

              <div className="rounded-xl border border-color_3 bg-color_2 p-4">
                <div className="mb-3 flex items-center gap-2"><Boxes size={18}/><h3 className="font-semibold">Mini-apps</h3><span className="ml-auto text-xs text-color_5">{Object.values(MINI_APP_SWITCHES).filter(app=>app.enabled).length} enabled</span></div>
                <p className="mb-3 text-xs text-color_5">Open an app overview to inspect its routes, features, inputs, outputs, data stores, and data flow.</p>
                <div className="space-y-2">{Object.entries(MINI_APP_SWITCHES).map(([id,app])=><div key={id} className="flex flex-wrap items-center gap-3 rounded-xl border border-color_3 bg-color_1 p-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-color_3 text-color_6"><Boxes size={18}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{app.name}</span><span className="mt-0.5 block text-xs text-color_5">{app.description}</span></span><span className={'rounded-full px-2.5 py-1 text-[10px] font-semibold '+(app.enabled?'bg-emerald-500/10 text-emerald-600':'bg-color_3 text-color_5')}>{app.enabled?'Enabled':'Disabled'}</span><button type="button" disabled={!app.enabled} onClick={()=>{setIsOpen(false);router.push('/control-center/apps/'+id);}} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-40">Overview</button><Link href={'/'+id} onClick={()=>setIsOpen(false)} aria-disabled={!app.enabled} className={'rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white '+(!app.enabled?'pointer-events-none opacity-40':'')}>Open app</Link></div>)}</div>
              </div>

              <div className="rounded-xl border border-color_3 bg-color_2 p-4">
                <div className="mb-3 flex items-center gap-2"><Database size={18} /><h3 className="font-semibold">Database</h3><span className="ml-auto text-xs text-color_5">Provider registry</span></div>
                <p className="mb-3 text-xs text-color_5">Click an Online database card to switch MainApp for everyone. Only admins can change this setting.</p>
                <div className="border-t border-color_3">{renderProviders('db', DATABASE_PROVIDERS)}</div>
                {isAdmin && process.env.NODE_ENV === 'development' && (
                  <div className="mt-4 border-t border-color_3 pt-4">
                    <h4 className="text-sm font-semibold">Run a database CRUD test</h4>
                    <p className="mt-1 text-xs leading-5 text-color_5">Choose either provider. This test creates, reads, updates, and deletes a temporary record without changing the active database setting.</p>
                    <form onSubmit={runDatabaseTest} className="mt-3 space-y-3">
                      <label className="block text-xs font-medium">
                        Database provider
                        <select value={databaseTestProvider} onChange={event => setDatabaseTestProvider(event.target.value as 'local-json' | 'appwrite')} className="mt-1.5 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4">
                          <option value="local-json">Local JSON</option>
                          <option value="appwrite">Appwrite</option>
                        </select>
                      </label>
                      <label className="block text-xs font-medium">
                        Test value
                        <input value={databaseTestValue} onChange={event => setDatabaseTestValue(event.target.value)} required minLength={1} maxLength={120} placeholder="Enter a value to save and read" className="mt-1.5 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4 outline-none focus:border-color_6" />
                      </label>
                      <button type="submit" disabled={databaseTestBusy || !databaseTestValue.trim()} className="w-full rounded-lg bg-color_6 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                        {databaseTestBusy ? 'Running CRUD test…' : 'Run CRUD test'}
                      </button>
                    </form>
                    {databaseTestError && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs leading-5 text-red-600">{databaseTestError}</p>}
                    {databaseTestResult && (
                      <div className="mt-3 rounded-lg border border-color_3 bg-color_1 p-3">
                        <p className="text-sm font-semibold">{databaseTestResult.ok ? 'All database checks passed' : 'Database test failed'}</p>
                        <p className="mt-1 text-xs text-color_5">Provider: {databaseTestResult.provider === 'appwrite' ? 'Appwrite' : 'Local JSON'}</p>
                        {databaseTestResult.failedAt && <p className="mt-1 text-xs text-red-600">Failed at: {databaseTestResult.failedAt.replaceAll('_', ' ')}</p>}
                        <ul className="mt-3 space-y-2">
                          {databaseTestResult.steps?.map(step => (
                            <li key={step.step} className="text-xs">
                              <div className="flex items-center justify-between gap-3">
                                <span>{step.step.replaceAll('_', ' ')}</span>
                                <span className={step.status === 'passed' ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>{step.status}</span>
                              </div>
                              {step.error && <p className="mt-1 break-words text-red-600">{[step.error.code, step.error.type, step.error.message].filter(Boolean).join(' — ')}</p>}
                              {step.note && <p className="mt-1 text-color_5">{step.note}</p>}
                            </li>
                          ))}
                        </ul>
                        {databaseTestResult.cleanup && <p className="mt-3 border-t border-color_3 pt-2 text-xs text-color_5">Cleanup: {databaseTestResult.cleanup}</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-color_3 bg-color_2 p-4">
                <div className="mb-3 flex items-center gap-2"><ShieldCheck size={18} /><h3 className="font-semibold">Authentication</h3><span className="ml-auto text-xs text-color_5">Provider registry</span></div>
                <p className="mb-3 text-xs text-color_5">Click an Online auth card to switch the sign-in provider. OAuth stays unavailable until its setup is complete.</p>
                <div className="border-t border-color_3">{renderProviders('auth', AUTH_PROVIDERS)}</div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-4">
                  <div className="min-w-0"><p className="text-sm font-medium">{user ? user.name : 'No account signed in'}</p><p className="text-xs text-color_5">{user ? user.email : 'Create an account or sign in'}</p></div>
                  {user ? <button type="button" disabled={busy} onClick={() => void handleSignOut()} className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-sm font-medium hover:bg-color_1 disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <LogOut size={15} />}{busy ? 'Signing out…' : 'Sign out'}</button> :
                    <Link href="/login" onClick={() => setIsOpen(false)} className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-sm font-semibold text-white hover:opacity-90"><LogIn size={15} /> Sign in</Link>}
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-color_2 p-3 text-xs text-color_5"><CircleHelp size={16} className="mt-0.5 shrink-0" /><p>Online means the connection check passed. Offline means the provider is not reachable or not configured. Click an Online provider card to make it active for everyone. Testing a connection does not switch providers.</p></div>
            {message && <p role="status" className="mt-3 rounded-lg border border-color_3 p-3 text-sm text-color_5">{message}</p>}
            <div className="mt-5 rounded-xl border-2 border-red-500/60 bg-red-500/5 p-4"><div className="flex items-start gap-3"><Trash2 size={18} className="mt-0.5 shrink-0 text-red-600"/><div className="min-w-0 flex-1"><h3 className="font-semibold text-red-700 dark:text-red-300">Delete all app data</h3><p className="mt-1 text-xs text-color_5">Removes this app’s LocalStorage database, local accounts, sessions, cart and saved preferences. Other websites’ data is not touched.</p><button type="button" onClick={deleteAllAppData} className="mt-3 rounded-lg border border-red-500/60 bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">Delete all data</button></div></div></div>
          </section>
        </div>
      )}
    </>
  );
}
