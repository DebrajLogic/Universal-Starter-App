import { ArrowDown, ArrowLeftRight, ArrowRight, Boxes, Layers3 } from 'lucide-react';
import type { MiniAppDependency } from './mini_app_registry';

const areaStyles: Record<string, string> = {
  AUTH: 'border-violet-500/40 bg-violet-500/5',
  DB: 'border-amber-500/40 bg-amber-500/5',
  THEMES: 'border-fuchsia-500/40 bg-fuchsia-500/5',
  LAYOUT: 'border-sky-500/40 bg-sky-500/5',
  'SHARED SERVICE': 'border-emerald-500/40 bg-emerald-500/5',
};

export function MiniAppConnectionMap({ appName, dependencies }: { appName: string; dependencies: MiniAppDependency[] }) {
  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-color_3 bg-color_2">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 px-5 py-4 sm:px-6">
        <div>
          <div className="flex items-center gap-2"><Layers3 size={18}/><h2 className="text-lg font-semibold">Main App connections</h2></div>
          <p className="mt-1 text-xs text-color_5">A top-level map of what this mini-app uses from the platform around it.</p>
        </div>
        <span className="rounded-full border border-color_3 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-color_5">External dependencies</span>
      </div>

      <div className="p-4 sm:p-6">
        <div className="rounded-2xl border-2 border-dashed border-color_3 bg-color_1 p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-color_5"><Boxes size={15}/> Main App platform boundary</div>
            <span className="text-[10px] text-color_5">Shared systems live outside the mini-app</span>
          </div>
          <div className="mx-auto mt-5 max-w-xl rounded-2xl border-2 border-color_6/50 bg-color_6/10 px-5 py-5 text-center shadow-sm">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-color_6 text-white"><Boxes size={20}/></div>
            <h3 className="mt-3 text-base font-bold">{appName} mini-app</h3>
            <p className="mt-1 text-xs text-color_5">Calls shared contracts and components. It should not know which provider is active.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">{dependencies.map(dep=><span key={dep.id} className="rounded-full border border-color_3 bg-color_2 px-2.5 py-1 text-[10px] text-color_5">{dep.name}</span>)}</div>
          </div>

          <div className="mx-auto flex h-9 items-center justify-center text-color_5"><ArrowDown size={18}/></div>
          <div className="mb-3 text-center text-[10px] font-semibold uppercase tracking-wider text-color_5">Connection points to shared Main App systems</div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {dependencies.map(dep=>(
              <article key={dep.id} className={`min-w-0 rounded-xl border p-4 ${areaStyles[dep.area] || 'border-color_3 bg-color_1'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div><span className="text-[9px] font-bold uppercase tracking-widest text-color_5">{dep.area}</span><h4 className="mt-1 text-sm font-semibold">{dep.name}</h4></div>
                  <ArrowLeftRight size={16} className="mt-1 shrink-0 text-color_5"/>
                </div>
                <p className="mt-2 text-xs leading-5 text-color_5">{dep.role}</p>
                <div className="mt-3 grid gap-2">
                  <div className="rounded-lg border border-color_3/70 bg-color_2/80 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-color_5"><ArrowRight size={12}/> Mini-app sends</p>
                    <ul className="mt-2 space-y-1.5">{dep.miniAppSends.map(item=><li key={item} className="text-xs leading-5">{item}</li>)}</ul>
                  </div>
                  <div className="rounded-lg border border-color_3/70 bg-color_2/80 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-color_5"><ArrowLeftRight size={12}/> Main App returns / provides</p>
                    <ul className="mt-2 space-y-1.5">{dep.mainAppReturns.map(item=><li key={item} className="text-xs leading-5">{item}</li>)}</ul>
                  </div>
                </div>
                <div className="mt-3 rounded-lg bg-color_2/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-color_5">If this changes...</p>
                  <p className="mt-1 text-xs leading-5 text-color_5">{dep.changeImpact}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-color_5">
          <span className="inline-flex items-center gap-1.5"><ArrowRight size={12}/> Request or action sent by the mini-app</span>
          <span className="inline-flex items-center gap-1.5"><ArrowLeftRight size={12}/> Data, result, or shared UI provided back</span>
        </div>
        <p className="mt-3 rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-xs leading-5 text-color_5">This map describes the current declared integration points. It is not automatic runtime tracing. When a mini-app starts using another shared service, add that dependency here so future platform changes have a clear impact map.</p>
      </div>
    </section>
  );
}
