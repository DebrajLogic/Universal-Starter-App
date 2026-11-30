"use client";

import * as Icons from "lucide-react";
import type { CheckState } from "./types";

export function StateLabel({ state }: { state: CheckState }) {
  const label = state === "online" ? "Online" : state === "checking" ? "Checking" : state === "offline" ? "Offline" : "Not tested";
  return <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold " + (state === "online" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : state === "checking" ? "border-blue-500/30 bg-blue-500/10 text-blue-600" : "border-color_3 bg-color_2 text-color_5")}>
    {state === "online" ? <Icons.CheckCircle2 size={12}/> : state === "checking" ? <Icons.Activity size={12} className="animate-spin"/> : <Icons.Activity size={12}/>}
    {label}
  </span>;
}
