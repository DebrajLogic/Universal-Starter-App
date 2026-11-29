// Central provider registry. Add entries when adapter implementations are ready.
import { MAINAPP_PROVIDERS } from '@/MainApp/config/providers';
export type ProviderDefinition = {
  id: string; name: string; detail: string;
  readiness: 'ready' | 'available' | 'setup';
  active: boolean;
  statusLabel: string;
};

export const DATABASE_PROVIDERS: ProviderDefinition[] = [
  { id: 'local-json', name: 'Local JSON', detail: 'MainApp server-side JSON database', readiness: MAINAPP_PROVIDERS.database === 'local-json' ? 'ready' : 'available', active: MAINAPP_PROVIDERS.database === 'local-json', statusLabel: 'MainApp JSON storage' },
  { id: 'localstorage', name: 'LocalStorage', detail: 'Legacy browser-based storage adapter', readiness: 'ready', active: false, statusLabel: 'Browser storage adapter' },
  { id: 'supabase', name: 'Supabase', detail: 'PostgreSQL cloud database', readiness: 'available', active: false, statusLabel: 'Adapter boilerplate available · credentials required' },
  { id: 'firebase', name: 'Firebase', detail: 'Cloud Firestore', readiness: 'available', active: false, statusLabel: 'Adapter available · credentials required' },
  { id: 'mongodb', name: 'MongoDB', detail: 'MongoDB database', readiness: 'available', active: MAINAPP_PROVIDERS.database === 'mongodb', statusLabel: 'MongoDB Atlas · MONGODB_URI + MONGODB_DB_NAME' },
  { id: 'appwrite', name: 'Appwrite', detail: 'Appwrite database', readiness: 'available', active: MAINAPP_PROVIDERS.database === 'appwrite', statusLabel: 'Appwrite TablesDB' },
];

export const AUTH_PROVIDERS: ProviderDefinition[] = [
  { id: 'local_session', name: 'Local Auth', detail: 'Browser-based accounts for local testing', readiness: 'ready', active: true, statusLabel: 'Local session adapter' },
  { id: 'oauth', name: 'OAuth', detail: 'Google / GitHub sign-in', readiness: 'setup', active: false, statusLabel: 'OAuth adapter not configured' },
];
