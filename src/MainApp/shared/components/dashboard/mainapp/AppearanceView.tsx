"use client";

// ============================================================================
// APPEARANCE VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import type { MainAppDashboardViewProps } from "./types";

export function AppearanceView({ mode, toggleMode, theme, themes, setTheme }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-APPEARANCE-VIEW" className="max-w-3xl space-y-5"><div className="rounded-xl border border-color_3 p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Color mode</h2><p className="mt-1 text-xs text-color_5">Switch between light and dark mode.</p></div><button type="button" onClick={toggleMode} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Use {mode === "dark" ? "light" : "dark"} mode</button></div></div><div className="rounded-xl border border-color_3 p-4"><h2 className="font-semibold">Theme</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{themes.map((item) => <button key={item.name} type="button" onClick={() => setTheme(item.name)} className={"rounded-lg border p-3 text-left text-xs font-semibold " + (theme.name === item.name ? "border-color_6 bg-color_6/10" : "border-color_3 hover:border-color_6")}>{item.name}{theme.name === item.name && <span className="ml-2 text-color_6">Current</span>}<span className="mt-2 flex gap-1">{Object.values(item[mode]).slice(0, 5).map((color, index) => <i key={index} className="h-3 w-6 rounded-full border border-black/10" style={{ backgroundColor: color }}/>)}</span></button>)}</div></div></div>
  );
}
