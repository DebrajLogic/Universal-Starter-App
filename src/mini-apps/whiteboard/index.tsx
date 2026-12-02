'use client';

// ============================================================================
// SA-WHITEBOARD-MAIN-APP
// Gives MainApp a real screen to open while the interactive canvas is built.
// The responsive starter keeps the new app visible without pretending that its
// planned canvas, scanner, or architecture tools already work.
// ============================================================================
import { Footer, Header } from "@/MainApp";

export default function WhiteboardApp({ slug }: { slug?: string[] }) {
  const activePath = slug?.length ? "/" + slug.join("/") : "/";

  return (
    <div
      data-component-id="SA-WHITEBOARD-MAIN-APP"
      className="flex min-h-screen flex-col bg-color_1 text-color_4"
    >
      <Header
        brandName="Architecture Whiteboard"
        brandHref="/whiteboard"
        navItems={[
          { label: "All Apps", href: "/" },
          { label: "Whiteboard", href: "/whiteboard" },
        ]}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-16">
        <section className="w-full rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
            Mini-app registered
          </p>

          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Visual Next.js Architecture Whiteboard
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-6 text-color_5 sm:text-base">
            Plan your app structure, map how data moves, and inspect the
            connections between pages, components, and services — all from one
            visual workspace.
          </p>

          <div className="mt-8 rounded-xl border border-dashed border-color_3 bg-color_1 p-5 sm:p-6">
            <h2 className="text-base font-semibold">
              Your workspace is ready for its first build
            </h2>
            <p className="mt-2 text-sm leading-6 text-color_5">
              The folder architecture is in place and MainApp can now open this
              mini-app. The interactive canvas and its tools are the next step.
            </p>
            <p className="mt-4 text-xs text-color_5">
              Current route: <code className="rounded bg-color_2 px-2 py-1">{activePath}</code>
            </p>
          </div>
        </section>
      </main>

      <Footer appName="Visual Next.js Architecture Whiteboard" />
    </div>
  );
}
