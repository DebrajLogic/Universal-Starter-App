// ============================================================================
// MAINAPP PUBLIC API
// One front door for mini-app services and reusable MainApp UI components.
// Keep provider and implementation paths behind this file.
// ============================================================================
import { auth } from '@/AUTH';
import { db } from '@/DB';
import { notifications } from '@/shared/notifications';

export { auth, db, notifications };
export { registerAccountCleanup } from '@/AUTH/account_cleanup';
export type { AuthUser } from '@/AUTH';
export type { BaseRecord, DbContract } from '@/DB';
export type { AppNotification } from '@/shared/notifications';

const MainApp = { auth, db, notifications };
export default MainApp;

// ============================================================================
// REUSABLE MAINAPP COMPONENTS
// Mini-apps can import shared account, layout, theme, and feedback UI here.
// ============================================================================
export { AccountSecurity, AuthSignOutButton, AuthForm, AuthGate } from '@/AUTH/components';
export { Header } from '@/shared/layout/Header';
export { Footer } from '@/shared/layout/Footer';
export { ThemeStudio } from '@/shared/themes/ThemeStudio';
export { useThemeMode } from '@/shared/themes/ThemeProvider';
export { notify } from '@/shared/plugins/toast/ToastPlugin';
