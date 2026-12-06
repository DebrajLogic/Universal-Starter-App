// Public database capability for mini-apps.
// Mini-apps import this facade and never import a provider adapter.
export { db } from "./db/db_switch";
export type {
  BaseRecord,
  DbAtomicChange,
  DbAtomicOperation,
  DbContract,
} from "./db/db_contract";
export type { CollectionSchema } from "./validation";
