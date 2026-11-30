"use client";

import { useMiniAppChrome } from "./MiniAppChromeProvider";

function ChromeButton({label, enabled, onToggle}: {label:string; enabled:boolean; onToggle:()=>void}) {
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={onToggle}
      className={"flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition " + (enabled ? "border-color_6 bg-color_1" : "border-color_3 bg-color_1/40 text-color_5")}
    >
      <span>{label}</span>
      <span className={"h-2 w-2 rounded-full " + (enabled ? "bg-emerald-500" : "bg-color_3")} />
    </button>
  );
}

export function AppChromeSwitches() {
  const chrome = useMiniAppChrome();
  if (!chrome?.available) return null;

  return (
    <>
      <ChromeButton label="App Header" enabled={chrome.header} onToggle={() => chrome.toggle("header")} />
      <ChromeButton label="App Footer" enabled={chrome.footer} onToggle={() => chrome.toggle("footer")} />
    </>
  );
}
