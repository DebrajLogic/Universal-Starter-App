"use server";

// ============================================================================
// CONTENT LIBRARY — AUTH ACTION
// Location: features/content/auth.actions.ts
// Purpose: Sign out using the server-side MainApp session store.
// ============================================================================

import { revalidatePath } from "next/cache";
import { auth } from "@/MainApp/server";

export async function signOutLibraryUser() {
  await auth.logout();
  revalidatePath("/content-library");
  revalidatePath("/content_library");
}
