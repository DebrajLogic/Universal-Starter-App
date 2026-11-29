'use client';

import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, Boxes, Check, ChevronDown, ChevronUp, Database, Layers3, LockKeyhole, Palette, PanelTop, Bell } from 'lucide-react';
import type { MiniAppDependency } from './mini_app_registry';

const serviceIcons: Record<string, typeof Boxes> = {
  AUTH: LockKeyhole,
  DB: Database,
  THEMES: Palette,
  LAYOUT: PanelTop,
  'SHARED SERVICE': Bell,
};

const serviceColors: Record<string, string> = {
  AUTH: 'border-violet-500/40 bg-violet-500/10 text-violet-600',
  DB: 'border-amber-500/40 bg-amber-500/10 text-amber-600',
  THEMES: 'border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-600',
  LAYOUT: 'border-sky-500/40 bg-sky-500/10 text-sky-600',
  'SHARED SERVICE': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600',
};

export function MiniAppConnectionMap({ appName, dependencies }: { appName: string; dependencies: MiniAppDependency[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(dependencies[0]?.id ?? null);
  const selected = dependencies.find((item) => item.id === selectedId) ?? null;

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-color_3 bg-color_2">
      <div className="border-b border-color_3 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2"><Layers3 size={18}/><h2 className="text-lg font-semibold">How this mini-app connects to the Main App</h2></div>
            <p className="mt-1 text-xs text-color_5">One glance: the mini-app on the left, the shared systems it uses on the right.</p>
          </div>
          <span className="rounded-full border border-color_3 px-3 py-1.5 text-[10px] font-semibold text-color_5">{dependencies.length} shared connections</span>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="rounded-2xl border-2 border-dashed border-color_3 bg-color_1 p-3 sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-color_5"><Boxes size={14}/> Main App platform</div>
          <div className="grid gap-4 lg:grid-cols-[minmax(190px,0.8fr)_minmax(100px,0.45fr)_minmax(0,1.5fr)] lg:items-stretch">
            <div className="flex flex-col justify-center rounded-2xl border-2 border-color_6/50 bg-color_6/10 p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-color_6 text-white"><Boxes size={23}/></div>
              <h3 className="mt-3 text-base font-bold">{appName}</h3>
              <p className="mt-1 text-xs leading-5 text-color_5">Mini-app</p>
              <div className="mt-4 rounded-xl bg-color_2/80 px-3 py-2 text-[11px] leading-5 text-color_5">Uses shared services through stable contracts — not provider-specific code.</div>
              <div className="mt-3 flex flex-wrap justify-center gap-1">{dependencies.map((dep) => <span key={dep.id} className="rounded-full border border-color_3 bg-color_2 px-2 py-1 text-[9px] text-color_5">{dep.name}</span>)}</div>
            </div>

            <div className="hidden flex-col justify-around py-3 lg:flex">
              {dependencies.map((dep) => (
                <div key={dep.id} className="flex items-center justify-center gap-1 text-[9px] font-semibold text-color_5">
                  <ArrowRight size={13}/><span className="whitespace-nowrap">request</span><ArrowLeftRight size={13}/><span className="whitespace-nowrap">response</span>
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">Shared systems</p>
                <p className="text-[10px] text-color_5">Select one to inspect</p>
              </div>
              {dependencies.map((dep) => {
                const Icon = serviceIcons[dep.area] || Layers3;
                const active = selectedId === dep.id;
                return (
                  <button key={dep.id} type="button" onClick={() => setSelectedId(active ? null : dep.id)} aria-expanded={active} className={'group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 text-left transition ' + (active ? 'border-color_6/60 bg-color_6/10 shadow-sm' : 'border-color_3 bg-color_2 hover:border-color_5/50')}>
                    <span className={'flex h-10 w-10 items-center justify-center rounded-xl border ' + (serviceColors[dep.area] || 'border-color_3 bg-color_1 text-color_5')}><Icon size={18}/></span>
                    <span className="min-w-0">
                      <span className="block text-[9px] font-bold uppercase tracking-widest text-color_5">{dep.area}</span>
                      <span className="mt-0.5 block truncate text-sm font-semibold text-color_4">{dep.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-color_5">{dep.role}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-color_5">{active ? 'Open' : 'View'} {active ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-color_3 bg-color_2 px-3 py-2 text-[10px] text-color_5 lg:hidden"><ArrowUpDownIcon/> Requests go to shared systems; results return to the mini-app.</div>
        </div>

        {selected ? (
          <div className="mt-4 overflow-hidden rounded-2xl border border-color_6/30 bg-color_1">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-color_3 px-4 py-3">
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-color_5">Selected connection</p><h3 className="mt-0.5 text-sm font-semibold">{selected.name}</h3></div>
              <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-color_5 hover:bg-color_3">Close details</button>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-700"><ArrowRight size={13}/> Mini-app sends to Main App</p>
                <ul className="mt-2 space-y-2">{selected.miniAppSends.map((item) => <li key={item} className="break-words rounded-lg bg-color_2 px-3 py-2 font-mono text-[11px] leading-5 text-color_4">{item}</li>)}</ul>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-700"><ArrowLeft size={13}/> Main App sends back</p>
                <ul className="mt-2 space-y-2">{selected.mainAppReturns.map((item) => <li key={item} className="rounded-lg bg-color_2 px-3 py-2 text-[11px] leading-5 text-color_4">{item}</li>)}</ul>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 md:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">If this shared system changes</p>
                <p className="mt-1 text-xs leading-5 text-color_5">{selected.changeImpact}</p>
              </div>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setSelectedId(dependencies[0]?.id ?? null)} className="mt-4 w-full rounded-xl border border-dashed border-color_3 px-4 py-3 text-xs font-semibold text-color_5 hover:bg-color_1">Choose a shared system to inspect its requests and responses</button>
        )}

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-color_5">
          <span className="inline-flex items-center gap-1.5"><ArrowRight size={12}/> Mini-app request / action</span>
          <span className="inline-flex items-center gap-1.5"><ArrowLeft size={12}/> Main App response / shared UI</span>
        </div>
        <p className="mt-3 text-[10px] leading-5 text-color_5">This is a declared architecture map, not live network tracing. Update the mini-app registry whenever its shared-service dependencies change.</p>
      </div>
    </section>
  );
}

function ArrowUpDownIcon() {
  return <span className="inline-flex items-center gap-0.5"><ArrowDown size={12}/><ArrowRight size={12}/></span>;
}
