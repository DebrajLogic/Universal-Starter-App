"use client";

// ============================================================================
// MINI-APP CHROME SETTINGS
// Stores each mini-app's MainApp header and footer visibility in this browser.
// The provider uses display: contents so it does not change the app layout.
// ============================================================================
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ChromePart = "header" | "footer";
type ChromeSettings = { header: boolean; footer: boolean };
type ChromeContextValue = ChromeSettings & {
  available: true;
  appId: string;
  toggle: (part: ChromePart) => void;
};
const ChromeContext = createContext<ChromeContextValue | null>(null);
const changeEvent = "mainapp-miniapp-chrome-change";
const storageKey = (appId: string) => "mainapp_miniapp_chrome_" + appId;
const defaults: ChromeSettings = { header: true, footer: true };

function readSettings(appId: string): ChromeSettings {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey(appId)) || "{}");
    return { header: value.header !== false, footer: value.footer !== false };
  } catch {
    return defaults;
  }
}

export function MiniAppChromeProvider({ appId, children }: { appId: string; children: ReactNode }) {
  const [settings, setSettings] = useState<ChromeSettings>(defaults);

  useEffect(() => {
    const sync = () => setSettings(readSettings(appId));
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey(appId)) sync();
    };
    sync();
    window.addEventListener(changeEvent, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(changeEvent, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [appId]);

  const toggle = useCallback((part: ChromePart) => {
    setSettings((current) => {
      const next = { ...current, [part]: !current[part] };
      try {
        window.localStorage.setItem(storageKey(appId), JSON.stringify(next));
        window.dispatchEvent(new Event(changeEvent));
      } catch {
        // Keep the current view unchanged when browser storage is blocked.
        return current;
      }
      return next;
    });
  }, [appId]);

  const value = useMemo(() => ({ ...settings, available: true as const, appId, toggle }), [settings, appId, toggle]);

  return (
    <ChromeContext.Provider value={value}>
      <div
        data-mini-app-chrome-root={appId}
        data-show-header={settings.header ? "true" : "false"}
        data-show-footer={settings.footer ? "true" : "false"}
        className="contents"
      >
        {children}
      </div>
    </ChromeContext.Provider>
  );
}

export function useMiniAppChrome() {
  return useContext(ChromeContext);
}
