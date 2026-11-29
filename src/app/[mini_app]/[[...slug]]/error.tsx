"use client";
import Link from "next/link";
import { useEffect } from "react";
export default function MiniAppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[MiniApp] Route error:", error); }, [error]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-color_1 px-5 py-12 text-color_4">
      <section role="alert" className="w-full max-w-lg rounded-2xl border border-color_3 bg-color_2 p-8 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-color_5">Mini-app error</p>
        <h1 className="mt-3 text-2xl font-semibold">This mini-app hit a snag.</h1>
        <p className="mt-3 text-sm leading-6 text-color_5">Something went wrong while loading this mini-app. MainApp is still running. Try again, or return to the home page.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="rounded-lg bg-color_6 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-color_4">Try Again</button>
          <Link href="/" className="rounded-lg border border-color_3 px-5 py-2.5 text-sm font-semibold text-color_4 transition hover:bg-color_3">MainApp Home</Link>
        </div>
      </section>
    </main>
  );
}