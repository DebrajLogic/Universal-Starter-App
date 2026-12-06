import { Suspense, type ReactNode } from "react";

import { MiniAppChromeProvider } from "@/MainApp";
import { getMiniAppLayout } from "@/mini-apps/registry";

type MiniAppLayoutProps = {
  children: ReactNode;
  params: Promise<{ mini_app: string }>;
};

// SA-MINI-APP-LAYOUT-BOUNDARY
// Let each mini-app prepare its own state without teaching MainApp its internals.
export default function MiniAppLayout({
  children,
  params,
}: MiniAppLayoutProps) {
  return (
    <Suspense
      fallback={
        <main
          data-component-id="SA-MINI-APP-LAYOUT-LOADING"
          role="status"
          aria-live="polite"
          className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10 text-color_5"
        >
          Loading mini-app...
        </main>
      }
    >
      <MiniAppLayoutContent params={params}>
        {children}
      </MiniAppLayoutContent>
    </Suspense>
  );
}

async function MiniAppLayoutContent({
  children,
  params,
}: MiniAppLayoutProps) {
  const { mini_app } = await params;
  const AppLayout = getMiniAppLayout(mini_app);

  return (
    <MiniAppChromeProvider appId={mini_app}>
      {AppLayout ? <AppLayout>{children}</AppLayout> : children}
    </MiniAppChromeProvider>
  );
}
