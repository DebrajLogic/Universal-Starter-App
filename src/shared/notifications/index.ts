import {
  createNotification,
  deleteNotification,
  deleteUserNotifications,
  getNotifications,
  markNotificationRead,
} from './notifications';

export type { AppNotification } from './notifications';

/**
 * Shared notification capability.
 * Mini-apps use these stable verbs instead of importing implementation files.
 */
export const notifications = {
  create: createNotification,
  getForUser: getNotifications,
  markRead: markNotificationRead,
  remove: deleteNotification,
  deleteForUser: deleteUserNotifications,
};

export {
  createNotification,
  deleteNotification,
  deleteUserNotifications,
  getNotifications,
  markNotificationRead,
};
