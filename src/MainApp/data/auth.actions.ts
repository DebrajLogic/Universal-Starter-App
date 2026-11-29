"use server";

// ============================================================================
// MAINAPP AUTH SERVER ACTIONS
// Location: src/MainApp/data/auth.actions.ts
// Purpose: Client forms call these actions; passwords never enter browser storage.
// ============================================================================

import { auth } from "@/MainApp/server";

export async function getCurrentMainAppUser() {
  return auth.getCurrentUser();
}

export async function registerMainAppUser(name: string, email: string, password: string) {
  return auth.register(name, email, password);
}

export async function loginMainAppUser(email: string, password: string) {
  return auth.login(email, password);
}

export async function logoutMainAppUser() {
  return auth.logout();
}

export async function changeMainAppPassword(currentPassword: string, newPassword: string) {
  return auth.changePassword(currentPassword, newPassword);
}

export async function deleteMainAppAccount() {
  return auth.deleteAccount();
}
