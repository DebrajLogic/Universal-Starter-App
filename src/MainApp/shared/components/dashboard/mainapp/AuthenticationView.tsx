"use client";

// ============================================================================
// AUTHENTICATION VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import * as Icons from "lucide-react";
import { StateLabel } from "./StateLabel";
import type { MainAppDashboardViewProps } from "./types";

export function AuthenticationView({ activeAuth, authCheck, testAuth, activateAuth, providerBusy, providerMessage }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-AUTH-VIEW" className="max-w-2xl rounded-xl border border-color_3 bg-color_2/40 p-4"><div className="flex flex-wrap items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2 text-color_6"><Icons.ShieldCheck size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">Local Auth</h2>{activeAuth === "local_session" && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">Active</span>}</div><div className="mt-2"><StateLabel state={authCheck}/></div></div><button type="button" onClick={() => void testAuth()} disabled={authCheck === "checking"} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-50">{authCheck === "checking" ? "Testing…" : "Test connection"}</button></div><div className="mt-4 flex justify-end border-t border-color_3 pt-3"><button type="button" onClick={() => void activateAuth()} disabled={activeAuth === "local_session" || !!providerBusy} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{providerBusy === "auth" ? "Switching…" : "Make active"}</button></div>{providerMessage && <p role="status" className="mt-3 rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}<p className="mt-3 text-xs text-color_5">OAuth is listed as a future adapter and is not available to activate yet.</p></div>
  );
}
