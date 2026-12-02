"use client";

import { useEffect, useState } from "react";
import { ManagerView } from "../../ManagerView";
import {
  getMiniAppRuntimeSettings,
  setMiniAppEnabled,
} from "@/MainApp/data/provider.actions";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import { MiniAppCard } from "./components/MiniAppCard";

export const MINI_APP_TABS = [
  { id: "apps-installed", label: "Installed Apps", value: "installed" },
  { id: "apps-registry", label: "App Registry", value: "registry" },
  { id: "apps-activity", label: "Activity", value: "activity" },
];

const CONTENT = {
  registry: {
    title: "Mini-app registry",
    description: "A placeholder for the platform app catalogue.",
    stats: [
      { label: "Available", value: "9", detail: "Sample catalogue" },
      { label: "Installed", value: "6", detail: "Sample total" },
    ],
    rows: [
      { label: "Ecommerce", value: "Installed" },
      { label: "Content Library", value: "Installed" },
      { label: "Booking", value: "Available" },
    ],
  },
  activity: {
    title: "Mini-app activity",
    description: "Recent sample events from mini-apps.",
    stats: [
      { label: "Events today", value: "248", detail: "Sample count" },
      { label: "Errors", value: "2", detail: "Sample count" },
    ],
    rows: [
      { label: "Ecommerce", value: "Healthy", status: "healthy" as const },
      { label: "Content Library", value: "Healthy", status: "healthy" as const },
      { label: "Blog", value: "Needs review", status: "warning" as const },
    ],
  },
};

type AppId = "ecommerce" | "blog" | "saas" | "content_library";
type AppStates = Record<AppId, boolean>;

const INSTALLED_APPS = Object.entries(MINI_APP_SWITCHES).map(
  ([id, app]) => ({ id: id as AppId, ...app }),
);

export function MiniAppManager({ activeTab }: { activeTab: string }) {
  const [appStates, setAppStates] = useState<Partial<AppStates>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (activeTab !== "installed") return;

    let isCurrent = true;

    // Load saved switches once so the cards always reflect the live app setup.
    void getMiniAppRuntimeSettings()
      .then((result) => {
        if (!isCurrent) return;

        if (!result.ok) {
          setError(result.error);
          return;
        }

        const nextStates = Object.fromEntries(
          Object.entries(result.settings).map(([id, settings]) => [
            id,
            settings.enabled,
          ]),
        ) as Partial<AppStates>;

        setAppStates(nextStates);
      })
      .catch((cause: unknown) => {
        if (!isCurrent) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load mini-app settings.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [activeTab]);

  async function handleToggle(appId: AppId) {
    const isEnabled = appStates[appId] ?? MINI_APP_SWITCHES[appId].enabled;
    const nextEnabled = !isEnabled;

    setBusyAppId(appId);
    setError("");
    setNotice("");

    try {
      const result = await setMiniAppEnabled(appId, nextEnabled);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setAppStates((current) => ({ ...current, [appId]: nextEnabled }));
      setNotice(
        MINI_APP_SWITCHES[appId].name +
          (nextEnabled ? " is now enabled." : " is now disabled."),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update this mini-app.",
      );
    } finally {
      setBusyAppId(null);
    }
  }

  if (activeTab !== "installed") {
    const content = CONTENT[activeTab as keyof typeof CONTENT];
    return content ? <ManagerView {...content} /> : null;
  }

  const enabledCount = INSTALLED_APPS.filter(
    ({ id, enabled }) => appStates[id] ?? enabled,
  ).length;

  return (
    <section className="space-y-6" aria-label="SA-MAINAPP-INSTALLED-MINI-APPS">
      <header>
        <h2 className="text-lg font-semibold text-color_4">
          Installed mini-apps
        </h2>
        <p className="mt-1 text-sm text-color_5">
          Open an app or control whether people can access it.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <section className="rounded-xl border border-color_3 bg-color_1 p-4">
          <p className="text-xs font-medium text-color_5">Installed</p>
          <p className="mt-2 text-2xl font-semibold text-color_4">
            {INSTALLED_APPS.length}
          </p>
          <p className="mt-1 text-xs text-color_5">Apps in the registry</p>
        </section>
        <section className="rounded-xl border border-color_3 bg-color_1 p-4">
          <p className="text-xs font-medium text-color_5">Enabled</p>
          <p className="mt-2 text-2xl font-semibold text-color_4">
            {enabledCount}
          </p>
          <p className="mt-1 text-xs text-color_5">Available to visitors</p>
        </section>
        <section className="rounded-xl border border-color_3 bg-color_1 p-4">
          <p className="text-xs font-medium text-color_5">Disabled</p>
          <p className="mt-2 text-2xl font-semibold text-color_4">
            {INSTALLED_APPS.length - enabledCount}
          </p>
          <p className="mt-1 text-xs text-color_5">Access switched off</p>
        </section>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {notice}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {INSTALLED_APPS.map((app) => (
            <div
              key={app.id}
              className="h-48 animate-pulse rounded-xl border border-color_3 bg-color_2"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {INSTALLED_APPS.map((app) => (
            <MiniAppCard
              key={app.id}
              appId={app.id}
              name={app.name}
              description={app.description}
              enabled={appStates[app.id] ?? app.enabled}
              isSaving={busyAppId === app.id}
              onToggle={() => void handleToggle(app.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
