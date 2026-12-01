"use client";

// =============================================================================
// ACCOUNT MENU (Make sign-in and account actions easy to reach)
// =============================================================================
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { auth } from "@/MainApp";
import type { AuthUser } from "@/MainApp/server";

export function LibraryAccountMenu({
  user,
}: {
  user: AuthUser | null;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  // Sign out and refresh the page so private links disappear at once.
  async function signOut() {
    setSigningOut(true);
    try {
      await auth.signOut();
      window.dispatchEvent(new Event("usa-auth-change"));
      router.push("/content_library");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) {
    return (
      <div data-inspector-name="INDEX-ACCOUNT-MENU" data-component="LibraryAccountMenu" className="flex items-center gap-2">
        <Link
          href="/login?next=%2Fcontent_library"
          className="rounded-full px-3 py-2 text-sm font-semibold text-color_5 hover:text-color_4"
        >
          Sign in
        </Link>
        <Link
          href="/register?next=%2Fcontent_library"
          className="rounded-full bg-color_6 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Join free
        </Link>
      </div>
    );
  }

  return (
    <div data-inspector-name="INDEX-ACCOUNT-MENU" data-component="LibraryAccountMenu" className="flex items-center gap-2">
      <span className="hidden max-w-32 truncate text-sm text-color_5 sm:block">
        {user.name}
      </span>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={signingOut}
        className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2 text-sm font-semibold hover:bg-color_3 disabled:opacity-50"
      >
        <LogOut size={15} />
        <span className="hidden sm:inline">
          {signingOut ? "Signing out" : "Sign out"}
        </span>
        <UserRound size={15} className="sm:hidden" />
      </button>
    </div>
  );
}
