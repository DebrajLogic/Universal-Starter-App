'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Settings, X, Database, ShieldCheck, Trash2, LogIn, LogOut,
  Palette, Boxes, Component, CircleHelp,
  LayoutDashboard, ShoppingBag, BookOpen, Layers, Library, ExternalLink,
} from 'lucide-react';
import type { AuthUser } from '@/AUTH/auth/auth_contract';
import { auth } from '@/AUTH';
import { useThemeMode } from '@/shared/themes/ThemeProvider';
import { AUTH_PROVIDERS, DATABASE_PROVIDERS, type ProviderDefinition } from './provider_registry';
import { MINI_APP_SWITCHES } from '@/mini-apps/mini_app_switches';
import { ActionButton } from '@/MainApp/ui/ActionButton';
import { FeedbackMessage } from '@/shared/FeedbackMessage';
import { ComponentInspector } from '@/MainApp/shared/components/ComponentInspector';
import { useComponentLabels } from '@/MainApp/shared/components/ComponentLabels';
import { getActiveProviderSettings, selectMainAppAuth, getMiniAppRuntimeSettings, updateMiniAppRuntimeSettings, setDatabaseProviderAvailability } from '@/MainApp/data/provider.actions';

type Status = 'connected' | 'connecting' | 'available' | 'offline' | 'error';
type StatusEntry = { state: Status; detail: string };
type StatusTone = 'success' | 'info' | 'muted' | 'danger';

function StatusPill({ label, tone = 'muted' }: {
  label: string;
  tone?: StatusTone;
}) {
  const styles: Record<StatusTone, string> = {
    success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    info: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    muted: 'border-color_3 bg-color_2 text-color_5',
    danger: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
  };

  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${styles[tone]}`}>
      {label}
    </span>
  );
}

function StatusBadge({ state, active = false }: StatusEntry & {
  active?: boolean;
}) {
  const tone: StatusTone = active || state === 'connected'
    ? 'success'
    : state === 'connecting'
      ? 'info'
      : state === 'error'
        ? 'danger'
        : 'muted';
  const label = active
    ? 'Active'
    : state === 'connecting'
      ? 'Working'
      : state === 'connected'
        ? 'Online'
        : state === 'error'
          ? 'Error'
          : 'Offline';

  return <StatusPill label={label} tone={tone} />;
}

// CC-MAINAPP-CONTROL-CENTER-TEST-LED
// Keep the LED dark until a test starts, then flash its result and switch off.
function TestLedButton({ providerName, onClick }: {
  providerName: string;
  onClick: () => Promise<boolean>;
}) {
  const [ledState, setLedState] = useState<
    'idle' | 'checking' | 'success' | 'failure'
  >('idle');
  const isChecking = ledState === 'checking';

  useEffect(() => {
    if (ledState !== 'success' && ledState !== 'failure') return;

    const duration = ledState === 'success' ? 900 : 520;
    const timeout = window.setTimeout(() => setLedState('idle'), duration);

    return () => window.clearTimeout(timeout);
  }, [ledState]);

  async function runTest() {
    if (isChecking) return;

    setLedState('checking');

    try {
      const passed = await onClick();
      setLedState(passed ? 'success' : 'failure');
    } catch {
      setLedState('failure');
    }
  }

  const ledColor = ledState === 'checking'
    ? 'bg-blue-400 shadow-[0_0_0_2px_rgba(59,130,246,0.2),0_0_11px_rgba(59,130,246,0.95)] animate-[pulse_0.8s_ease-in-out_infinite]'
    : ledState === 'success'
      ? 'bg-emerald-400 shadow-[0_0_0_2px_rgba(16,185,129,0.2),0_0_11px_rgba(16,185,129,0.95)]'
      : ledState === 'failure'
        ? 'bg-red-500 shadow-[0_0_0_2px_rgba(239,68,68,0.2),0_0_11px_rgba(239,68,68,0.95)] animate-[pulse_0.22s_ease-in-out_2]'
        : 'bg-[#101318] shadow-[inset_0_1px_2px_rgba(0,0,0,0.95)]';

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="text-xs font-medium text-color_5" aria-live="polite">
        {isChecking ? 'Checking...' : 'Test'}
      </span>
      <button
        type="button"
        data-component-id="CC-MAINAPP-CONTROL-CENTER-TEST-LED-BUTTON"
        onClick={() => void runTest()}
        disabled={isChecking}
        aria-label={'Test ' + providerName + ' connection'}
        aria-busy={isChecking}
        title="Test connection"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-[#343941] bg-gradient-to-br from-[#343941] via-[#191d23] to-[#090b0e] shadow-[inset_0_2px_3px_rgba(255,255,255,0.12),inset_0_-4px_6px_rgba(0,0,0,0.9),0_2px_5px_rgba(0,0,0,0.3)] transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={'h-[9px] w-[9px] rounded-full border border-black/80 ' + ledColor} />
      </button>
    </div>
  );
}

// CC-MAINAPP-CONTROL-CENTER-SETTING-SWITCH
// Use a switch only when the control turns a setting on or off.
function SettingSwitch({ checked, label, disabled = false, onChange }: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${checked ? 'border-emerald-600 bg-emerald-600' : 'border-color_3 bg-color_3'}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[23px]' : 'left-0.5'}`} />
    </button>
  );
}

// CC-MAINAPP-CONTROL-CENTER-MINI-APP-ICON
// Give each app a clear, full-size marker that balances its name and status.
function MiniAppIcon({ appId }: { appId: string }) {
  const iconClassName = 'h-6 w-6';

  switch (appId) {
    case 'ecommerce':
      return <ShoppingBag className={iconClassName} />;
    case 'blog':
      return <BookOpen className={iconClassName} />;
    case 'saas':
      return <Layers className={iconClassName} />;
    case 'content_library':
      return <Library className={iconClassName} />;
    default:
      return <Boxes className={iconClassName} />;
  }
}

// CC-MAINAPP-CONTROL-CENTER-PROVIDER-ROW
// Stack each provider name and status so every row stays aligned.
function ProviderRow({ kind, provider, status, active, error, success, onToggle, onSelect, canSelect, statusLabel, statusTone, availabilityEnabled, availabilityDisabled, availabilitySupported, dimmed, onAvailabilityChange, onErrorDismiss, onSuccessDismiss }: {
  kind: 'db' | 'auth';
  provider: ProviderDefinition;
  status: StatusEntry;
  active: boolean;
  error?: string;
  success?: string;
  onToggle: () => Promise<boolean>;
  onSelect: () => void;
  canSelect: boolean;
  statusLabel?: string;
  statusTone?: StatusTone;
  availabilityEnabled?: boolean;
  availabilityDisabled?: boolean;
  availabilitySupported?: boolean;
  dimmed?: boolean;
  onAvailabilityChange?: () => void;
  onErrorDismiss?: () => void;
  onSuccessDismiss?: () => void;
}) {
  return (
    <div
      data-component-id="CC-MAINAPP-CONTROL-CENTER-PROVIDER-ROW"
      className={`min-w-0 rounded-lg px-3 py-3 transition-colors hover:bg-color_2 ${dimmed ? 'opacity-55' : ''}`}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-color_2 text-color_6">
          {kind === 'db' ? <Database size={23} /> : <ShieldCheck size={23} />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="max-w-full truncate text-sm font-semibold">{provider.name}</span>
          {statusLabel ? (
            <StatusPill label={statusLabel} tone={statusTone} />
          ) : (
            <StatusBadge {...status} active={active} />
          )}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <TestLedButton
            providerName={provider.name}
            onClick={onToggle}
          />
          {kind === 'db' && typeof availabilityEnabled === 'boolean' && (
            <SettingSwitch
              checked={availabilityEnabled}
              label={
                availabilitySupported
                  ? 'Turn ' + provider.name + (availabilityEnabled ? ' off' : ' on')
                  : provider.name + ' availability control is not supported yet'
              }
              disabled={availabilityDisabled}
              onChange={() => onAvailabilityChange?.()}
            />
          )}
          {kind === 'auth' && canSelect && (
            <button
              type="button"
              onClick={onSelect}
              className="inline-flex min-h-8 items-center justify-center rounded-md bg-color_6 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 active:translate-y-px active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6 focus-visible:ring-offset-2"
            >Make active</button>
          )}
        </div>
      </div>
      {error && (
        <FeedbackMessage
          type="error"
          message={error}
          prefix="Connection failed"
          className="mt-2 text-xs"
          onDismiss={() => onErrorDismiss?.()}
        />
      )}
      {success && (
        <FeedbackMessage
          type="success"
          message={success}
          prefix="Success"
          className="mt-2 text-xs"
          onDismiss={() => onSuccessDismiss?.()}
        />
      )}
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
  const [availableDatabases, setAvailableDatabases] = useState<string[]>([]);
  const [databaseSwitchBusy, setDatabaseSwitchBusy] = useState<Record<string, boolean>>({});
  const [miniAppSettings, setMiniAppSettings] = useState<Record<string, { enabled: boolean; database: 'local-json' | 'appwrite' | 'mongodb'; auth: 'local_session' }>>({});
  const [miniAppBusy, setMiniAppBusy] = useState<Record<string, boolean>>({});
  const currentRole = (user as (AuthUser & { role?: string }) | null)?.role;
  const isAdmin = currentRole === 'admin' || currentRole === 'super_admin';
  const isSuperAdmin = currentRole === 'super_admin';
  const componentLabels = useComponentLabels(isSuperAdmin);
  const [inspectorEnabled, setInspectorEnabled] = useState(false);

  function toggleInspector() {
    const next = !inspectorEnabled;
    try {
      window.localStorage.setItem('mainapp_component_inspector', String(next));
      setInspectorEnabled(next);
      window.dispatchEvent(new Event('mainapp-component-inspector-change'));
    } catch {
      setMessage('Could not save the Component Inspector setting in this browser.');
    }
  }

  useEffect(() => {
    if (!isSuperAdmin) {
      setInspectorEnabled(false);
      return;
    }
    const syncInspector = () => {
      try { setInspectorEnabled(window.localStorage.getItem('mainapp_component_inspector') === 'true'); }
      catch { setInspectorEnabled(false); }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'mainapp_component_inspector') syncInspector();
    };
    syncInspector();
    window.addEventListener('mainapp-component-inspector-change', syncInspector);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('mainapp-component-inspector-change', syncInspector);
      window.removeEventListener('storage', handleStorage);
    };
  }, [isSuperAdmin]);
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

  async function refreshMiniAppSettings() {
    const result = await getMiniAppRuntimeSettings();
    if (result.ok) setMiniAppSettings(result.settings);
  }

  function announceMiniAppSettingsChange() {
    window.dispatchEvent(new Event('usa-mini-app-settings-change'));
    try { window.localStorage.setItem('usa-mini-app-settings-updated', String(Date.now())); } catch { /* storage may be blocked */ }
  }

  async function refreshStatus() {
    await refreshMiniAppSettings();
    try {
      const selected = await getActiveProviderSettings();
      if ('ok' in selected && selected.ok === false) throw new Error(selected.error);
      setActiveDatabase(selected.database);
      setActiveAuth(selected.auth);
      setAvailableDatabases(selected.availableDatabases);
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
    for (const providerId of ["local-json", "appwrite", "mongodb"] as const) {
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

  async function checkProvider(
    kind: 'db' | 'auth',
    provider: ProviderDefinition,
  ): Promise<boolean> {
    const key = kind + ':' + provider.id;
    setProviderErrors(previous => ({ ...previous, [key]: '' }));
    setProviderSuccesses(previous => ({ ...previous, [key]: '' }));
    setStatuses(previous => ({ ...previous, [key]: { state: 'connecting', detail: 'Running adapter check' } }));
    try {
      if (provider.readiness === 'setup') {
        throw new Error(provider.statusLabel);
      }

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
        return true;
      }
      if (kind === 'db' && provider.id !== 'localstorage') {
        const response = await fetch('/api/control-center/database-health?provider=' + encodeURIComponent(provider.id), { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Connection check failed.');
        setStatuses(previous => ({ ...previous, [key]: { state: 'connected', detail: 'Server connection check passed' } }));
        const success = 'Database connection check passed.';
        setProviderSuccesses(previous => ({ ...previous, [key]: success }));
        return true;
      }
      await refreshStatus();
      const success = 'Connection check passed.';
      setProviderSuccesses(previous => ({ ...previous, [key]: success }));
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown provider error';
      setStatuses(previous => ({ ...previous, [key]: { state: 'error', detail: 'Connection failed' } }));
      setProviderErrors(previous => ({ ...previous, [key]: detail }));
      return false;
    }
  }

  // CC-MAINAPP-DATABASE-MASTER-SWITCH
  // Turn a MainApp database on or off without changing which provider is selected.
  async function toggleDatabaseAvailability(provider: ProviderDefinition) {
    const key = 'db:' + provider.id;
    const isEnabled = availableDatabases.includes(provider.id);

    setDatabaseSwitchBusy(previous => ({ ...previous, [provider.id]: true }));
    setProviderErrors(previous => ({ ...previous, [key]: '' }));
    setMessage('');

    try {
      const result = await setDatabaseProviderAvailability(
        provider.id as 'local-json' | 'appwrite' | 'mongodb',
        !isEnabled,
      );

      if (!result.ok) throw new Error(result.error);

      setAvailableDatabases(result.availableDatabases);
      router.refresh();
    } catch (error) {
      setProviderErrors(previous => ({
        ...previous,
        [key]: error instanceof Error
          ? error.message
          : 'Could not change database availability.',
      }));
    } finally {
      setDatabaseSwitchBusy(previous => ({ ...previous, [provider.id]: false }));
    }
  }

  async function updateMiniAppSetting(appId: string, patch: { enabled?: boolean; database?: 'local-json' | 'appwrite' | 'mongodb'; auth?: 'local_session' }) {
    setMiniAppBusy(previous => ({ ...previous, [appId]: true }));
    setMessage('');
    try {
      const result = await updateMiniAppRuntimeSettings(appId, patch);
      if (!result.ok) throw new Error(result.error);
      setMiniAppSettings(previous => ({ ...previous, [appId]: result.settings }));
      announceMiniAppSettingsChange();
      setMessage('Mini-app settings saved.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update mini-app settings.');
    } finally {
      setMiniAppBusy(previous => ({ ...previous, [appId]: false }));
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

  async function activateProvider(provider: ProviderDefinition) {
    const key = 'auth:' + provider.id;
    setProviderErrors(previous => ({ ...previous, [key]: '' }));
    setProviderSuccesses(previous => ({ ...previous, [key]: '' }));
    setStatuses(previous => ({ ...previous, [key]: { state: 'connecting', detail: 'Connecting...' } }));
    try {
      const result = await selectMainAppAuth(provider.id as 'local_session');
      if ('ok' in result && result.ok === false) throw new Error(result.error);
      setActiveAuth(result.auth);
      setStatuses(previous => ({ ...previous, [key]: { state: 'connected', detail: 'Provider is active' } }));
      const success = provider.name + ' is now active for everyone.';
      setProviderSuccesses(previous => ({ ...previous, [key]: success }));
      router.refresh();
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Provider could not be selected.';
      setStatuses(previous => ({ ...previous, [key]: { state: 'error', detail: 'Connection failed' } }));
      setProviderErrors(previous => ({ ...previous, [key]: detail }));
    }
  }

  // CC-MAINAPP-DATABASE-STATUS-SORT
  // Only providers wired into MainApp can be Online or Available; other listed adapters stay Offline.
  const getDatabaseStatus = (provider: ProviderDefinition) => {
    const isManaged = provider.id === 'local-json' || provider.id === 'appwrite' || provider.id === 'mongodb';
    const isEnabled = availableDatabases.includes(provider.id);
    const connectionPassed = statuses['db:' + provider.id]?.state === 'connected';

    if (!isManaged || !connectionPassed) {
      return { label: 'Offline', tone: 'muted' as const, rank: 2 };
    }
    if (isEnabled) {
      return { label: 'Online', tone: 'success' as const, rank: 0 };
    }
    return { label: 'Available', tone: 'info' as const, rank: 1 };
  };

  const renderProviders = (kind: 'db' | 'auth', providers: ProviderDefinition[]) => {
    const orderedProviders = kind === 'db'
      ? [...providers].sort((first, second) =>
          getDatabaseStatus(first).rank - getDatabaseStatus(second).rank,
        )
      : providers;

    return orderedProviders.map(provider => {
    const active = kind === 'db' ? activeDatabase === provider.id : activeAuth === provider.id;
    const isManagedDatabase = kind === 'db' && (
      provider.id === 'local-json' || provider.id === 'appwrite' || provider.id === 'mongodb'
    );
    const isDatabaseEnabled = availableDatabases.includes(provider.id);
    const databaseStatus = kind === 'db' ? getDatabaseStatus(provider) : null;
    const supported = provider.id === 'local_session';
    const canSelect = kind === 'auth' && isAdmin && !active && supported && statuses['auth:' + provider.id]?.state === 'connected';
    return <ProviderRow key={provider.id} kind={kind} provider={provider}
      status={statuses[kind + ':' + provider.id] ?? { state: 'offline', detail: 'No status check registered' }}
      statusLabel={databaseStatus?.label}
      statusTone={databaseStatus?.tone}
      availabilityEnabled={kind === 'db' ? isManagedDatabase && isDatabaseEnabled : undefined}
      availabilitySupported={isManagedDatabase}
      dimmed={kind === 'db' && databaseStatus?.label === 'Offline'}
      availabilityDisabled={
        !isSuperAdmin ||
        !isManagedDatabase ||
        databaseStatus?.label === 'Offline' ||
        !!databaseSwitchBusy[provider.id] ||
        (active && isDatabaseEnabled)
      }
      onAvailabilityChange={() => void toggleDatabaseAvailability(provider)}
      active={kind === 'auth' && active}
      canSelect={canSelect}
      error={providerErrors[kind + ':' + provider.id]}
      success={providerSuccesses[kind + ':' + provider.id]}
      onErrorDismiss={() => setProviderErrors(previous => ({ ...previous, [kind + ':' + provider.id]: '' }))}
      onSuccessDismiss={() => setProviderSuccesses(previous => ({ ...previous, [kind + ':' + provider.id]: '' }))}
      onToggle={() => checkProvider(kind, provider)}
      onSelect={() => void activateProvider(provider)} />;
    });
  };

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

            {isAdmin && (
              <Link href="/" onClick={() => setIsOpen(false)} className="mt-4 inline-flex w-full items-center justify-between rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-sm font-semibold transition hover:border-color_6 hover:bg-color_6/5">
                <span className="flex items-center gap-2"><LayoutDashboard size={17} className="text-color_6"/> Open MainApp dashboard</span>
                <span className="text-xs text-color_5">MainApp</span>
              </Link>
            )}

            {isSuperAdmin && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-color_6/10 text-color_6"><Boxes size={17}/></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">Component Inspector</span>
                    <span className="mt-0.5 block text-xs text-color_5">{inspectorEnabled ? 'ON · Hover to identify components' : 'OFF · Inspector is not listening'}</span>
                  </span>
                  <button type="button" role="switch" aria-checked={inspectorEnabled}
                    aria-label="Toggle Component Inspector"
                    onClick={toggleInspector}
                    className={'relative h-7 w-12 shrink-0 rounded-full border transition ' + (inspectorEnabled ? 'border-emerald-600 bg-emerald-600' : 'border-color_3 bg-color_3')}>
                    <span className={'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ' + (inspectorEnabled ? 'left-[25px]' : 'left-0.5')}/>
                  </button>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-color_6/10 text-color_6"><Component size={17}/></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">Components Labels</span>
                    <span className="mt-0.5 block text-xs text-color_5">{componentLabels.enabled ? 'ON · Labels are visible' : 'OFF · Labels are hidden'}</span>
                  </span>
                  <button type="button" role="switch" aria-checked={componentLabels.enabled}
                    aria-label="Toggle Components Labels"
                    onClick={componentLabels.toggle}
                    className={'relative h-7 w-12 shrink-0 rounded-full border transition ' + (componentLabels.enabled ? 'border-emerald-600 bg-emerald-600' : 'border-color_3 bg-color_3')}>
                    <span className={'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ' + (componentLabels.enabled ? 'left-[25px]' : 'left-0.5')}/>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 space-y-4">
              <section data-component-id="CC-MAINAPP-CONTROL-CENTER-MINI-APP-GRID" className="rounded-xl border border-color_3 bg-color_2 p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Boxes size={18}/><h3 className="text-sm font-semibold">Mini-apps</h3>
                  <span className="ml-auto rounded-full border border-color_3 bg-color_1 px-2.5 py-1 text-[11px] font-medium text-color_5">
                    {Object.entries(MINI_APP_SWITCHES).filter(([id, app]) => miniAppSettings[id]?.enabled ?? app.enabled).length} / {Object.keys(MINI_APP_SWITCHES).length} enabled
                  </span>
                </div>
                <div className="rounded-xl border border-color_3 bg-color_1 p-1 shadow-inner shadow-black/10">
                  <div className="divide-y divide-color_3">
                    {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => {
                      const setting = miniAppSettings[id] ?? { enabled: app.enabled, database: 'local-json' as const, auth: 'local_session' as const };
                      const disabled = !!miniAppBusy[id] || !isAdmin;
                      return (
                        <div key={id} data-component-id="CC-MAINAPP-CONTROL-CENTER-MINI-APP-ROW" className="flex min-w-0 items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-color_2">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-color_3 text-color_6"><MiniAppIcon appId={id}/></span>
                          <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                            <span className="max-w-full truncate text-sm font-semibold">{app.name}</span>
                            <StatusPill label={setting.enabled ? 'Enabled' : 'Paused'} tone={setting.enabled ? 'success' : 'muted'} />
                          </span>
                          {setting.enabled ? (
                            <Link
                              href={'/' + id}
                              onClick={() => setIsOpen(false)}
                              aria-label={'Open ' + app.name}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-color_6 transition hover:bg-color_6/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6"
                            >
                              Open <ExternalLink size={13} />
                            </Link>
                          ) : (
                            <span className="shrink-0 px-2 py-1.5 text-xs text-color_5">Paused</span>
                          )}
                          <SettingSwitch
                            checked={setting.enabled}
                            label={'Turn ' + app.name + (setting.enabled ? ' off' : ' on')}
                            disabled={disabled}
                            onChange={() => void updateMiniAppSetting(id, { enabled: !setting.enabled })}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              <section data-component-id="CC-MAINAPP-CONTROL-CENTER-DATABASE-SECTION" className="rounded-xl border border-color_3 bg-color_2 p-3 sm:p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Database size={18}/><h3 className="text-sm font-semibold">Database</h3>
                  <span className="ml-auto text-[11px] text-color_5">Provider settings</span>
                </div>
                <p className="mb-3 text-xs leading-5 text-color_5">Switch a database on or off for troubleshooting. Test checks its connection without changing the switch.</p>
                <div className="rounded-xl border border-color_3 bg-color_1 p-1 shadow-inner shadow-black/10">
                  <div className="divide-y divide-color_3">
                    {renderProviders('db', DATABASE_PROVIDERS)}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-color_3 pt-3">
                  {isSuperAdmin && <Link href="/control-center/database-migration" className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6"><Database size={15}/> Database Migration Studio</Link>}
                  {isAdmin && <button type="button" onClick={() => { setIsOpen(false); router.push('/control-center/data-manager'); }} className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"><Database size={15}/> Manage data</button>}
                </div>
              </section>

              <section data-component-id="CC-MAINAPP-CONTROL-CENTER-AUTH-SECTION" className="rounded-xl border border-color_3 bg-color_2 p-3 sm:p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <ShieldCheck size={18}/><h3 className="text-sm font-semibold">Authentication</h3>
                  <span className="ml-auto text-[11px] text-color_5">Sign-in provider</span>
                </div>
                <p className="mb-3 text-xs leading-5 text-color_5">Check the active sign-in method. OAuth becomes available after its setup is complete.</p>
                <div className="rounded-xl border border-color_3 bg-color_1 p-1 shadow-inner shadow-black/10">
                  <div className="divide-y divide-color_3">
                    {renderProviders('auth', AUTH_PROVIDERS)}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-color_3 bg-color_1 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user ? user.name : 'No account signed in'}</p>
                    <p className="truncate text-xs text-color_5">{user ? user.email : 'Create an account or sign in'}</p>
                  </div>
                  {user ? <ActionButton type="button" isLoading={busy} loadingText="Signing out…" onClick={handleSignOut} icon={<LogOut size={15}/>} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_1 disabled:opacity-50">Sign out</ActionButton> :
                    <Link href="/login" onClick={() => setIsOpen(false)} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white hover:opacity-90"><LogIn size={15}/> Sign in</Link>}
                </div>
              </section>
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

            </div>
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-color_2 p-3 text-xs text-color_5">
              <CircleHelp size={16} className="mt-0.5 shrink-0"/>
              <p>Online means the database switch is on. Available means its connection check passed, but the switch is off. Offline means the provider is not configured or its connection check failed. The active MainApp database cannot be switched off here.</p>
            </div>
            {message && <p role="status" className="mt-3 rounded-lg border border-color_3 p-3 text-sm text-color_5">{message}</p>}
            <div className="mt-5 rounded-xl border-2 border-red-500/60 bg-red-500/5 p-4"><div className="flex items-start gap-3"><Trash2 size={18} className="mt-0.5 shrink-0 text-red-600"/><div className="min-w-0 flex-1"><h3 className="font-semibold text-red-700 dark:text-red-300">Delete all app data</h3><p className="mt-1 text-xs text-color_5">Removes this app’s LocalStorage database, local accounts, sessions, cart and saved preferences. Other websites’ data is not touched.</p><button type="button" onClick={deleteAllAppData} className="mt-3 rounded-lg border border-red-500/60 bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">Delete all data</button></div></div></div>
          </section>
        </div>
      )}
      {isSuperAdmin && inspectorEnabled && <ComponentInspector enabled />}
    </>
  );
}
