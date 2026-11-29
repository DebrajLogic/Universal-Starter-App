// Server-only database entry point.
// Import this from Server Components and Server Actions only.
import 'server-only';

export { db_file } from './db/server/db_file';
export type { BaseRecord, DbContract } from './db/db_contract';
