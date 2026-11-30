"use client";

// ============================================================================
// COMPONENT INSPECTOR VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import * as Icons from "lucide-react";
import type { MainAppDashboardViewProps } from "./types";
import { AppChromeSwitches } from "../../AppChromeSwitches";

export function ComponentInspectorView({ componentInspectorEnabled, toggleComponentInspector }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-COMPONENT-INSPECTOR-VIEW" className="max-w-3xl space-y-5">
      <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-2"><Icons.Component size={18} className="text-color_6"/><h2 className="text-base font-bold">Component X-Ray</h2></div>
            <p className="mt-2 text-sm leading-6 text-color_5">Hover over buttons, cards, panels, and other interface parts. The overlay shows the nearest named React component. Use Alt + click to copy its name and source path when available.</p>
          </div>
          <button type="button" role="switch" aria-checked={componentInspectorEnabled} onClick={toggleComponentInspector}
            className={"relative h-8 w-14 shrink-0 rounded-full border transition " + (componentInspectorEnabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}
            aria-label="Toggle component inspector">
            <span className={"absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all " + (componentInspectorEnabled ? "left-[30px]" : "left-1")}/>
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-color_3 pt-4">
          <span className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (componentInspectorEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{componentInspectorEnabled ? "Inspector is ON" : "Inspector is OFF"}</span>
          <span className="text-xs text-color_5">Saved in this browser · Works across app routes</span>
        </div>
      </section>
      <section className="rounded-xl border border-color_3 p-5">
        <h3 className="text-sm font-semibold">How to use it</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-color_5">
          <li>Turn the switch ON.</li>
          <li>Move your pointer over an interface element to see its component name.</li>
          <li>Hold Alt and click to copy the component name. If a source path is available, it is copied too.</li>
        </ol>
        <p className="mt-3 text-xs leading-5 text-color_5">React does not provide source paths in every build. Add data-component and data-source attributes to important wrappers when you need an exact file path.</p>
      </section>
      <section className="rounded-xl border border-color_3 bg-color_2 p-5">
        <h3 className="text-sm font-semibold">App header and footer</h3>
        <p className="mt-1 text-xs text-color_5">Show or hide the actual app header and footer.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2"><AppChromeSwitches /></div>
      </section>
    </div>
  );
}
