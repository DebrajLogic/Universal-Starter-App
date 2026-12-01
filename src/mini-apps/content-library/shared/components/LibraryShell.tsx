// =============================================================================
// INDEX APP SHELL (Give every page the same calm, clear frame)
// =============================================================================
import type { ReactNode } from "react";
import type { AuthUser } from "@/MainApp/server";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { LibraryAccountMenu } from "./LibraryAccountMenu";

export function LibraryShell({
  user,
  children,
}: {
  user: AuthUser | null;
  children: ReactNode;
}) {
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  return (
    <div
      data-inspector-name="INDEX-MAIN-APP-SHELL"
      data-component="LibraryShell"
      className="flex min-h-screen flex-col bg-color_1 text-color_4"
    >
      <Header
        brandName="Index"
        brandHref="/content_library"
        navItems={[
          { label: "Discover", href: "/content_library/explore" },
          ...(user ? [{ label: "My library", href: "/content_library/my-library" }] : []),
          ...(isAdmin ? [{ label: "Studio", href: "/content_library/admin" }] : []),
        ]}
        rightSlot={<LibraryAccountMenu user={user} />}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer
        appName="Index"
        message="Index · A thoughtful home for useful things."
        className="mt-12"
      />
    </div>
  );
}
