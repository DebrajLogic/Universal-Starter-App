"use server";

// Shared Content Library authentication actions.
import { revalidatePath } from "next/cache";
import { auth } from "@/MainApp/server";

export async function signOutLibraryUser() {
  await auth.logout();
  revalidatePath("/content-library");
  revalidatePath("/content_library");
}
