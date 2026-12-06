"use client";

// SA-CONTROL-CENTER-APP-ERROR
// Recover this app settings screen without taking down the Control Center.
import Link from "next/link";
import { useEffect } from "react";

export default function MiniAppOverviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Control Center] Mini-app settings failed:", error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <section
        data-component-id="SA-CONTROL-CENTER-APP-ERROR"
        role="alert"
        className="w-full max-w-lg space-y-4 rounded-xl border border-color_3 bg-color_2 p-6"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-color_5">
          Mini-app settings
        </p>
        <h1 className="text-2xl font-semibold text-color_4">
          This screen hit a snag.
        </h1>
        <p className="text-sm leading-6 text-color_5">
          The Control Center is still running. Try loading these settings again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-color_6 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Try again
          </button>
          <Link
            href="/control-center"
            className="rounded-lg border border-color_3 px-4 py-2 text-sm font-semibold text-color_4"
          >
            Back to Control Center
          </Link>
        </div>
      </section>
    </main>
  );
}
