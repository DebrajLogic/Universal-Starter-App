// ============================================================================
// MAINAPP PUBLIC API — CLIENT-SAFE
// Location: src/MainApp/index.ts
// Purpose: Shared client-safe auth actions, DB compatibility facade and UI.
// Server Components, queries and Server Actions use @/MainApp/server instead.
// ============================================================================

import { db } from "@/DB";
import { notifications } from "@/shared/notifications";
import {
  changeMainAppPassword,
  deleteMainAppAccount,
  getCurrentMainAppUser,
  loginMainAppUser,
  logoutMainAppUser,
  registerMainAppUser,
} from "./data/auth.actions";

const roleRank = { public: 0, user: 1, admin: 2, super_admin: 3 } as const;

export const auth = {
  getCurrentUser: getCurrentMainAppUser,
  signUp: registerMainAppUser,
  register: registerMainAppUser,
  signIn: loginMainAppUser,
  login: loginMainAppUser,
  signOut: logoutMainAppUser,
  logout: logoutMainAppUser,
  changePassword: changeMainAppPassword,
  deleteAccount: deleteMainAppAccount,
  hasAccess(userRole: keyof typeof roleRank | null | undefined, requiredRole: keyof typeof roleRank) {
    return userRole ? roleRank[userRole] >= roleRank[requiredRole] : requiredRole === "public";
  },
};

export { db, notifications };
export { getNotificationPreferences, saveNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";
export { createNotificationRecord } from "@/shared/notifications/notification.actions";
export type { NotificationPreferences } from "@/shared/notifications/notification-preferences.actions";
export const services = { notifications };
export { registerAccountCleanup } from "@/AUTH/account_cleanup";
export type { AuthUser } from "@/MainApp/server";
export type { BaseRecord, DbAtomicChange, DbAtomicOperation, DbContract } from "@/DB";
export type { CollectionSchema } from "@/DB";
export type { AppNotification } from "@/shared/notifications";
export { exportLocalStorageToJson, stringifyLocalStorageExport } from "./utils/local-storage-export";
export type { LocalStorageExportEntry, LocalStorageJsonExport, LocalStorageMiniAppGroup } from "./utils/local-storage-export";

const MainApp = { auth, db, notifications, services };
export default MainApp;

// ============================================================================
// REUSABLE MAINAPP COMPONENTS
// ============================================================================

export { AccountSecurity, AuthSignOutButton, AuthForm, AuthGate } from "@/AUTH/components";
export { Header } from "@/shared/layout/Header";
export { MiniAppChromeProvider } from "./shared/components/MiniAppChromeProvider";
export { DashboardCategoryTabs } from "./shared/components/DashboardCategoryTabs";
export { AppChromeSwitches } from "./shared/components/AppChromeSwitches";
export { Footer } from "@/shared/layout/Footer";
export { ThemeStudio } from "@/shared/themes/ThemeStudio";
export { useThemeMode } from "@/shared/themes/ThemeProvider";
export { notify } from "@/shared/plugins/toast/ToastPlugin";

export { ActionButton } from "./ui/ActionButton";
export type { ActionButtonProps } from "./ui/ActionButton";

export { Skeleton } from "./ui/Skeleton";
export { Breadcrumbs } from "./ui/Breadcrumbs";
export type { BreadcrumbItem } from "./ui/Breadcrumbs";
export type { BreadcrumbsProps } from "./ui/Breadcrumbs";

// ============================================================================
// SHARED DASHBOARD
// Mini-apps import the new workspace shell with: import { Dashboard } from "@/MainApp".
// The old MainApp dashboard remains available from "@/MainApp/ui" temporarily.
// ============================================================================
export { Dashboard, Shell, SubTabs } from "./shared/components/dashboard";
export { DeveloperShell } from "./shared/components/DeveloperShell";
export type { SubTabsProps } from "./shared/components/dashboard";
export type { ShellProps as DashboardProps } from "./shared/components/dashboard";
export type { DashboardFeatures } from "./shared/components/dashboard/Shell";

export { ErrorBoundary } from "./shared/components/ErrorBoundary";

export { DashboardStatCard } from "./ui";

export { ThemeStudio } from "@/shared/themes/ThemeStudio";
