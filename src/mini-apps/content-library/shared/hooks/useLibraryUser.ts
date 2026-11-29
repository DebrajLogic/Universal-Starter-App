'use client';

// ============================================================================
// CONTENT LIBRARY — CURRENT USER HOOK
// Location: shared/hooks/useLibraryUser.ts
// Purpose: Consume only the safe user prop supplied by the Server Component.
// No browser storage, auth SDK, or server calls belong in this hook.
// ============================================================================

import { useMemo } from "react";
import type { AuthUser } from "@/MainApp/server";

export function useLibraryUser(user: AuthUser | null) {
  return useMemo(() => ({ user, checkingUser: false }), [user]);
}
