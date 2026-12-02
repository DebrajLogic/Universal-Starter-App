"use client";

// ============================================================================
// SA-WHITEBOARD-HOME-VIEW
// Helps people choose the right canvas before they start building.
// Universal Whiteboard stays freeform; Next.js Whiteboard starts with a spine.
// ============================================================================
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Braces,
  Network,
  PencilRuler,
  Shapes,
} from "lucide-react";

const WHITEBOARD_CHOICES = [
  {
    href: "/whiteboard/universal",
    title: "Universal Whiteboard",
    eyebrow: "FREEFORM CANVAS",
    description: "Start with a clear canvas. Sketch ideas, add notes, and connect anything.",
    icon: Shapes,
    tone: "indigo",
    preview: "blank",
    action: "Open blank canvas",
  },
  {
    href: "/whiteboard/nextjs",
    title: "Next.js Whiteboard",
    eyebrow: "STRUCTURED ARCHITECTURE",
    description: "Start with common Next.js files already in place. Move, rename, group, and connect blocks as you design your app.",
    icon: Braces,
    tone: "cyan",
    preview: "spine",
    action: "Open Next.js canvas",
  },
] as const;

function CanvasPreview({ type }: { type: "blank" | "spine" }) {
  if (type === "blank") {
    return (
      <div
        data-component-id="SA-WHITEBOARD-HOME-CANVAS-PREVIEW-BLANK"
        data-inspector-name="Blank canvas card preview"
        aria-hidden="true"
        className="relative h-40 overflow-hidden rounded-xl border border-color_3 bg-[#0c1018]"
        style={{
          backgroundImage: "radial-gradient(rgba(148,163,184,.28) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg border border-white/10 bg-[#171d29] px-3 py-2 text-[10px] text-slate-400">
          <PencilRuler size={13} />
          Empty canvas
        </div>
      </div>
    );
  }

  return (
    <div
      data-component-id="SA-WHITEBOARD-HOME-CANVAS-PREVIEW-SPINE"
      data-inspector-name="Next.js spine card preview"
      aria-hidden="true"
      className="relative h-40 overflow-hidden rounded-xl border border-color_3 bg-[#0c1018]"
      style={{
        backgroundImage: "radial-gradient(rgba(148,163,184,.2) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      <div className="absolute left-1/2 top-3 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-cyan-300/70 bg-cyan-950/90">
        <Braces size={14} className="text-cyan-200" />
      </div>
      <div className="absolute left-1/2 top-12 h-24 w-[3px] -translate-x-1/2 rounded-full bg-cyan-400/80" />
      {[0, 1, 2].map((item) => (
        <div key={"left-wire-" + item} className="absolute h-px w-[10%] bg-cyan-400/60" style={{ top: 65 + item * 25, left: "40%" }} />
      ))}
      {[0, 1, 2].map((item) => (
        <div key={"right-wire-" + item} className="absolute h-px w-[10%] bg-cyan-400/60" style={{ top: 65 + item * 25, left: "50%" }} />
      ))}
      {[0, 1, 2].map((item) => (
        <div key={item} className="absolute h-5 w-16 rounded border border-slate-500/60 bg-slate-800/90" style={{ top: 55 + item * 25, left: "24%" }} />
      ))}
      {[0, 1, 2].map((item) => (
        <div key={item} className="absolute h-5 w-16 rounded border border-slate-500/60 bg-slate-800/90" style={{ top: 55 + item * 25, right: "24%" }} />
      ))}
    </div>
  );
}

export function WhiteboardHomeView() {
  return (
    <section
      data-component-id="SA-WHITEBOARD-HOME-VIEW"
      data-inspector-name="Whiteboard mode selection screen"
      className="mx-auto w-full max-w-5xl"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">
          One home. Two ways to think.
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-color_4 sm:text-5xl">
          Which whiteboard do you want to open?
        </h1>
        <p className="mt-4 text-sm leading-6 text-color_5 sm:text-base">
          Use a freeform canvas for open ideas. Use the Next.js canvas when
          every page, feature, engine, and shared component needs a clear place.
        </p>
      </div>

      <div className="mt-9 grid gap-5 md:grid-cols-2">
        {WHITEBOARD_CHOICES.map((choice, index) => {
          const Icon = choice.icon;

          return (
            <motion.div
              key={choice.href}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.08 }}
            >
              <Link
                href={choice.href}
                data-component-id={index === 0 ? "SA-UNIVERSAL-WHITEBOARD-CARD" : "SA-NEXTJS-WHITEBOARD-CARD"}
                data-inspector-name={choice.title}
                className="group flex h-full flex-col rounded-2xl border border-color_3 bg-color_2 p-4 transition duration-200 hover:-translate-y-1 hover:border-color_6 hover:shadow-xl sm:p-5"
              >
                <CanvasPreview type={choice.preview} />
                <div className="mt-5 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_1 text-color_6">
                      <Icon size={21} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.15em] text-color_5">
                        {choice.eyebrow}
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-color_4 sm:text-xl">
                        {choice.title}
                      </h2>
                    </div>
                  </div>
                  <ArrowUpRight className="mt-1 shrink-0 text-color_5 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-color_6" size={20} />
                </div>
                <p className="mt-3 flex-1 text-sm leading-6 text-color_5">
                  {choice.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-color_6">
                  {choice.action}
                  <ArrowUpRight size={15} />
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-color_3 bg-color_2/60 p-4">
        <Network className="mt-0.5 shrink-0 text-color_6" size={18} />
        <p className="text-xs leading-5 text-color_5">
          The Next.js canvas starts with one root and one vertical backbone.
          Common project files sit beside it. You can move, rename, delete,
          group, and connect them as your architecture takes shape.
        </p>
      </div>
    </section>
  );
}
