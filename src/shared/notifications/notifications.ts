import type { BaseRecord } from '@/DB';
import { registerAccountCleanup } from '@/AUTH/account_cleanup';
import {
  createNotificationRecord,
  deleteNotificationRecord,
  deleteUserNotificationRecords,
  getNotificationRecords,
  markNotificationReadRecord,
} from './notification.actions';

export type AppNotification = BaseRecord & {
  user_id: string;
  title: string;
  message: string;
  product_name?: string;
  product_image?: string;
  order_id?: string;
  href?: string;
  read_at?: string;
};

function notifyChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('usa-notifications-change'));
}

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  return getNotificationRecords(userId);
}

export async function createNotification(data: Omit<Partial<AppNotification>, 'id'> & Pick<AppNotification, 'user_id' | 'title' | 'message'>): Promise<AppNotification> {
  const saved = await createNotificationRecord(data);
  notifyChanged();
  return saved;
}

export async function markNotificationRead(id: string): Promise<void> {
  await markNotificationReadRecord(id);
  notifyChanged();
}

export async function deleteNotification(id: string): Promise<void> {
  await deleteNotificationRecord(id);
  notifyChanged();
}

export async function deleteUserNotifications(userId: string): Promise<void> {
  await deleteUserNotificationRecords(userId);
  notifyChanged();
}

// Notifications own their records, so they clean up as part of shared account deletion.
registerAccountCleanup('shared-notifications', async user => {
  await deleteUserNotifications(user.id);
});
