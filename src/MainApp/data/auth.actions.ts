"use server";
import { auth } from "@/MainApp/server";
type ActionError = { ok: false; error: string };
function toActionError(error: unknown, fallback: string): ActionError {
  const message = error instanceof Error ? error.message : fallback;
  console.error("[MainApp] Auth action failed:", error);
  return { ok: false, error: message || fallback };
}
export async function getCurrentMainAppUser() {
  try { return await auth.getCurrentUser(); }
  catch (error) { return toActionError(error, "Could not load your account."); }
}
export async function registerMainAppUser(name: string, email: string, password: string) {
  try { return await auth.register(name, email, password); }
  catch (error) { return toActionError(error, "Could not create your account."); }
}
export async function loginMainAppUser(email: string, password: string) {
  try { return await auth.login(email, password); }
  catch (error) { return toActionError(error, "Could not sign you in."); }
}
export async function logoutMainAppUser() {
  try { return await auth.logout(); }
  catch (error) { return toActionError(error, "Could not sign you out."); }
}
export async function changeMainAppPassword(currentPassword: string, newPassword: string) {
  try { return await auth.changePassword(currentPassword, newPassword); }
  catch (error) { return toActionError(error, "Could not change your password."); }
}
export async function deleteMainAppAccount() {
  try { return await auth.deleteAccount(); }
  catch (error) { return toActionError(error, "Could not delete your account."); }
}