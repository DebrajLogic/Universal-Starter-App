// E-Commerce account cleanup runs through the server-side Local JSON database.
import { registerAccountCleanup } from '@/MainApp';
import { cleanupEcommerceAccount } from './data/server-actions';

registerAccountCleanup('ecommerce', async user => {
  await cleanupEcommerceAccount(user.id);
});
