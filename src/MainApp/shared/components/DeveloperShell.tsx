"use client";

// ============================================================================
// DEVELOPER SHELL
// Shared Super Admin controls shown inside every dashboard Developer group.
// Mini-app chrome switches appear only when this shell is inside a mini-app.
// ============================================================================
import { ComponentLabelsToggle } from "./ComponentLabels";
import { useMiniAppChrome } from "./MiniAppChromeProvider";

function SettingSwitch({ label, enabled, onToggle }: { label: string; enabled: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
      <span className="min-w-0 text-xs font-semibold text-color_5">{label}</span>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={enabled}
        onClick={onToggle}
        className={"relative h-6 w-11 shrink-0 rounded-full border transition-colors " + (enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}
      >
        <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all " + (enabled ? "left-[23px]" : "left-0.5")} />
      </button>
    </div>
  );
}

export function DeveloperShell({ labelsEnabled, onToggleLabels }: { labelsEnabled: boolean; onToggleLabels: () => void }) {
  const chrome = useMiniAppChrome();

  return (
    <section data-component-id="SA-DEVELOPER-SHELL" className="mt-2 border-t border-color_3 pt-2">
      <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5">Developer tools</p>
      <ComponentLabelsToggle enabled={labelsEnabled} onToggle={onToggleLabels} />
      {chrome?.available && (
        <div className="mt-2 border-t border-color_3 pt-2">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wide text-color_5">Mini-app layout</p>
          <SettingSwitch label="MainApp header" enabled={chrome.header} onToggle={() => chrome.toggle("header")} />
          <SettingSwitch label="MainApp footer" enabled={chrome.footer} onToggle={() => chrome.toggle("footer")} />
          <p className="px-3 pb-1 text-[10px] leading-4 text-color_5">Saved for this mini-app in this browser.</p>
        </div>
      )}
    </section>
  );
}
