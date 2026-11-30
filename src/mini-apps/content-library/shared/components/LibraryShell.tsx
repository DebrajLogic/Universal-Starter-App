'use client';

// ============================================================================
// CONTENT LIBRARY — SHARED APP SHELL
// Location: shared/components/LibraryShell.tsx
// Purpose: Shared header, navigation, sign-out action, and footer.
// ============================================================================

import Link from "next/link";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { ActionButton } from "@/MainApp/ui/ActionButton";
import { signOutLibraryUser } from "../auth.actions";
import type { AuthUser } from "@/MainApp/server";

interface LibraryShellProps {
  user: AuthUser | null;
  children: React.ReactNode;
}

export function LibraryShell({ user, children }: LibraryShellProps) {
  const accountLinks = user ? (
    <div className="flex items-center gap-3">
      <span className="hidden text-xs text-color_5 sm:inline">{user.name} · {user.role}</span>
      <ActionButton
        type="button"
        onClick={async () => {
          await signOutLibraryUser();
          window.location.assign("/login");
        }}
        loadingText="Signing out..."
        className="rounded-lg border border-color_3 px-3 py-2 text-sm font-semibold text-color_4 hover:bg-color_3 disabled:opacity-50"
      >
        Sign out
      </ActionButton>
    </div>
  ) : (
    <div className="flex items-center gap-3">
      <Link href="/login?next=%2Fcontent_library" className="text-sm font-semibold text-color_5 hover:text-color_4">Sign in</Link>
      <Link href="/register?next=%2Fcontent_library" className="rounded-lg bg-color_6 px-3 py-2 text-sm font-semibold text-white hover:opacity-90">Create account</Link>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-color_1 text-color_4">
      <div data-mini-app-header="true" className="contents">
      <Header
        brandName="Content Library"
        brandHref="/content_library"
        navItems={[
          { label: "Library", href: "/content_library" },
          ...(user ? [{ label: "My Library", href: "/content_library/my-library" }] : []),
          ...(user?.role === "admin" ? [{ label: "Admin", href: "/content_library/admin" }] : []),
        ]}
        rightSlot={accountLinks}
      />
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">{children}</main>
      <div data-mini-app-footer="true" className="contents"><Footer appName="Content Library" /></div>
    </div>
  );
}
