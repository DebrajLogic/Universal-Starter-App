'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Boxes, CheckCircle2, CircleDot, Database, ExternalLink, FileInput, FileOutput, Layers3, Workflow } from 'lucide-react';
import { getMiniAppOverview } from './mini_app_registry';
import { MiniAppConnectionMap } from './MiniAppConnectionMap';
import { UIComponentShowcase } from './UIComponentShowcase';

const stageStyles = {
  input: 'border-color_3 bg-color_1',
  app: 'border-color_3 bg-color_1',
  service: 'border-color_3 bg-color_1',
  storage: 'border-color_3 bg-color_1',
  output: 'border-color_3 bg-color_1'
};
const stageIcons = { input: FileInput, app: Boxes, service: Layers3, storage: Database, output: FileOutput };

export function MiniAppDetails({ appId }: { appId: string }) {
  const [activeTab, setActiveTab] = useState<'connections' | 'internal' | 'components'>('connections');
  const app = getMiniAppOverview(appId);
  if (!app) return null;
  return <main className="min-h-screen bg-color_1 text-color_4">
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-color_5 transition hover:text-color_4"><ArrowLeft size={16}/> Back to main app</Link>
      <section className="mt-6 overflow-hidden rounded-3xl border border-color_3 bg-color_2">
        <div className="border-b border-color_3 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-color_3 px-3 py-1 text-[11px] font-semibold">{app.id}</span><span className={'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold '+(app.maturity==='Working mini-app'?'border border-color_3 text-color_5':'border border-color_3 text-color_5')}><CircleDot size={11}/>{app.maturity}</span></div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{app.name}</h1>
          <p className="mt-2 text-sm font-medium text-color_4">{app.tagline}</p>
          <p className="mt-4 max-w-4xl text-sm leading-7 text-color_5">{app.summary}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3"><Link href={app.route} className="inline-flex items-center gap-2 rounded-full border border-color_3 bg-color_1 px-4 py-2.5 text-xs font-semibold text-color_4">Open mini-app <ArrowUpRight size={14}/></Link><span className="rounded-full border border-color_3 px-3 py-2 text-xs text-color_5">Route: {app.route}</span></div>
        </div>
        <div className="grid gap-0 divide-y divide-color_3 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5"><p className="text-xs text-color_5">Features</p><p className="mt-1 text-2xl font-semibold tabular-nums">{app.features.length}</p></div>
          <div className="p-5"><p className="text-xs text-color_5">Routes</p><p className="mt-1 text-2xl font-semibold tabular-nums">{app.routes.length}</p></div>
          <div className="p-5"><p className="text-xs text-color_5">Data collections</p><p className="mt-1 text-2xl font-semibold tabular-nums">{app.stores.length}</p></div>
        </div>
      </section>

      <div className="mt-7 flex flex-wrap gap-2 rounded-2xl border border-color_3 bg-color_2 p-2">
        <button type="button" onClick={() => setActiveTab('connections')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'connections' ? 'border border-color_5 bg-color_1 text-color_4' : 'text-color_5 hover:bg-color_3'}`}>Main App connections</button>
        <button type="button" onClick={() => setActiveTab('internal')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'internal' ? 'border border-color_5 bg-color_1 text-color_4' : 'text-color_5 hover:bg-color_3'}`}>Internal Workings</button>
        <button type="button" onClick={() => setActiveTab('components')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'components' ? 'border border-color_5 bg-color_1 text-color_4' : 'text-color_5 hover:bg-color_3'}`}>UI & Component Preview</button>
      </div>

      {activeTab === 'connections' ? <MiniAppConnectionMap appName={app.name} dependencies={app.dependencies}/> : activeTab === 'components' ? <UIComponentShowcase appId={appId}/> : <div>
      <section className="mt-8"><div className="flex items-center gap-2"><Workflow size={18}/><h2 className="text-xl font-semibold">How data moves through this app</h2></div><p className="mt-1 text-sm text-color_5">This diagram is built from the app map below. Each box shows one real step in the current flow.</p>
        <div className={"mt-5 grid gap-3 "+(app.flow.length===5?"lg:grid-cols-5":"lg:grid-cols-4")}>{app.flow.map((stage,index)=>{const Icon=stageIcons[stage.kind];return <div key={stage.title} className="relative min-w-0"><article className={'h-full rounded-2xl border p-4 '+stageStyles[stage.kind]}><div className="flex items-center gap-2"><Icon size={17}/><h3 className="text-sm font-semibold">{stage.title}</h3></div><p className="mt-2 text-xs leading-5 text-color_5">{stage.detail}</p><ul className="mt-3 space-y-2">{stage.items.map(item=><li key={item} className="flex gap-2 text-xs leading-5"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-color_4"/><span>{item}</span></li>)}</ul></article>{index<app.flow.length-1&&<span className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-color_5 lg:block"><ArrowRight size={18}/></span>}{index<app.flow.length-1&&<div className="flex justify-center py-2 text-color_5 lg:hidden"><ArrowDown size={18}/></div>}</div>})}</div>
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><FileInput size={17}/><h2 className="text-lg font-semibold">Inputs</h2></div><p className="mt-1 text-xs text-color_5">What the mini-app receives from users, routes, and shared services.</p><div className="mt-4 space-y-4">{app.inputs.map(group=><div key={group.group}><h3 className="text-xs font-semibold text-color_4">{group.group}</h3><ul className="mt-2 space-y-2">{group.items.map(item=><li key={item} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs leading-5">{item}</li>)}</ul></div>)}</div></section>
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><FileOutput size={17}/><h2 className="text-lg font-semibold">Outputs</h2></div><p className="mt-1 text-xs text-color_5">What the mini-app returns, displays, or saves.</p><div className="mt-4 space-y-4">{app.outputs.map(group=><div key={group.group}><h3 className="text-xs font-semibold text-color_4">{group.group}</h3><ul className="mt-2 space-y-2">{group.items.map(item=><li key={item} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs leading-5">{item}</li>)}</ul></div>)}</div></section>
      </div>

      <section className="mt-6 rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><Database size={18}/><h2 className="text-lg font-semibold">Data stores and operations</h2></div><p className="mt-1 text-xs text-color_5">Collections and services that this mini-app currently reads or writes.</p>{app.stores.length?<div className="mt-4 grid gap-3 md:grid-cols-2">{app.stores.map(store=><article key={store.name} className="rounded-xl border border-color_3 bg-color_1 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-mono text-xs font-semibold">{store.name}</h3><div className="flex flex-wrap gap-1">{store.operations.map(op=><span key={op} className="rounded-full bg-color_3 px-2 py-1 text-[10px] text-color_5">{op}</span>)}</div></div><p className="mt-2 text-xs leading-5 text-color_5">{store.purpose}</p></article>)}</div>:<p className="mt-4 rounded-xl border border-dashed border-color_3 p-5 text-sm text-color_5">No app-specific data collections are connected yet.</p>}</section>

      <section className="mt-6 rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><Layers3 size={18}/><h2 className="text-lg font-semibold">Service request and response map</h2></div><p className="mt-1 text-xs text-color_5">See what each shared service receives and what it sends back.</p><div className="mt-4 grid gap-3 md:grid-cols-2">{app.services.map(service=><article key={service.name} className="rounded-xl border border-color_3 bg-color_1 p-4"><h3 className="text-sm font-semibold">{service.name}</h3><p className="mt-1 text-xs leading-5 text-color_5">{service.role}</p><p className="mt-2 text-[10px] font-semibold text-color_4">{service.direction}</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-color_2 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Receives</p><p className="mt-1 text-xs leading-5">{service.receives}</p></div><div className="rounded-lg bg-color_2 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Returns</p><p className="mt-1 text-xs leading-5">{service.returns}</p></div></div></article>)}</div></section>

      <section className="mt-6 rounded-2xl border border-color_3 bg-color_2 p-5"><h2 className="text-lg font-semibold">Routes and screens</h2><ul className="mt-3 grid gap-2 md:grid-cols-2">{app.routes.map(route=><li key={route} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 font-mono text-xs">{route}</li>)}</ul></section>

      <p className="mt-4 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs leading-5 text-color_5">This diagram and these maps are rendered from the mini-app registry, not from a generated image. When the app gains a route, input, output, API, or data collection, update its registry entry so this overview stays accurate. This is a code map, not live network tracing.</p>
      <section className="mt-6 rounded-2xl border border-color_3 bg-color_2 p-5"><h2 className="text-sm font-semibold">Scope and current limits</h2><ul className="mt-3 space-y-2">{app.notes.map(note=><li key={note} className="text-xs leading-6 text-color_5">{note}</li>)}</ul></section>
      <div className="mt-8 flex justify-between border-t border-color_3 pt-5"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-color_5 hover:text-color_4"><ArrowLeft size={15}/> Main app</Link><Link href={app.route} className="inline-flex items-center gap-2 text-sm font-semibold text-color_4 hover:underline">Open {app.name}<ExternalLink size={14}/></Link></div>
      </div>}
    </div>
  </main>;
}
