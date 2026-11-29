'use client';

// ============================================================================
// AUTH GATE — CLIENT-SAFE SESSION CHECK
// Location: src/AUTH/components/AuthGate.tsx
// Purpose: Ask MainApp's server action to validate the HttpOnly session.
// ============================================================================

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { getCurrentMainAppUser } from "@/MainApp/data/auth.actions";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentMainAppUser().then((user) => {
      if (!active) return;
      if (user) setAllowed(true);
      else router.replace("/login?next=" + encodeURIComponent(pathname || "/"));
    }).catch(() => {
      if (active) router.replace("/login?next=" + encodeURIComponent(pathname || "/"));
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, [pathname, router]);

  if (checking || !allowed) {
    return <div className="flex min-h-[60vh] items-center justify-center gap-2 bg-color_1 text-sm text-color_5"><LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> Checking your session...</div>;
  }
  return <>{children}</>;
}
