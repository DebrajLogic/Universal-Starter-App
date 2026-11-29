// ============================================================================
// AUTH GATE — SERVER SESSION CHECK
// Location: src/AUTH/components/AuthGate.tsx
// Purpose: Protect server-rendered content using the HttpOnly MainApp session.
// ============================================================================

import { redirect } from "next/navigation";
import { auth } from "@/MainApp/server";

export async function AuthGate({ children }: { children: React.ReactNode }) {
  const user = await auth.getCurrentUser();
  if (!user) redirect("/login");
  return <>{children}</>;
}
