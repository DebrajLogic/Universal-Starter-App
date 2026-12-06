"use client";

// SA-MINI-APP-SEGMENT-ERROR
// Keep a mini-app layout crash inside its own recovery screen.
import Link from "next/link";
import { useEffect } from "react";

export default function MiniAppSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MiniApp] Layout failed:", error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10 text-color_4">
      <section
        data-component-id="SA-MINI-APP-SEGMENT-ERROR"
        role="alert"
        className="w-full max-w-lg space-y-4 rounded-2xl border border-color_3 bg-color_2 p-6 shadow-xl"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-color_5">
          Mini-app workspace
        </p>
        <h1 className="text-2xl font-semibold">This workspace hit a snag.</h1>
        <p className="text-sm leading-6 text-color_5">
          MainApp is still running. Try loading this workspace again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-color_6 px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-color_3 px-4 py-2 text-sm font-semibold"
          >
            MainApp Home
          </Link>
        </div>
      </section>
    </main>
  );
}
