// Load every mini-app's account cleanup module before an account is deleted.
// Add one import here whenever a new mini-app registers owned data cleanup.
import '@/shared/notifications/notifications';
import '@/web_apps/ecommerce/account_cleanup';
