// One front door for every mini-app.
// Keep provider and implementation paths behind these shared capabilities.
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
