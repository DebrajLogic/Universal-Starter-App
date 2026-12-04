// Load every mini-app's account cleanup module before an account is deleted.
// Add one import here whenever a new mini-app registers owned data cleanup.
import '@/shared/notifications';
import '@/mini-apps/ecommerce/shared/account-cleanup';
import '@/mini-apps/resource-hub/shared/account-cleanup';

import '@/shared/notifications/notification-preferences.actions';
