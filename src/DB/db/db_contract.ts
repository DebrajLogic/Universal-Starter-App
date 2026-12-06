// =============================================================================
// UNIVERSAL RECORD SHAPE & CRUD RULES (Every DB adapter must follow this)
// =============================================================================

export interface BaseRecord {
  id: string;
  created_at?: string;
}

export type DbAtomicOperation =
  | {
      kind: "decrement";
      collection: string;
      id: string;
      field: string;
      amount: number;
      minimum?: number;
    }
  | {
      kind: "insert";
      collection: string;
      record: BaseRecord;
    }
  | {
      kind: "delete";
      collection: string;
      id: string;
    };

export type DbAtomicChange = {
  collection: string;
  before: BaseRecord | null;
  after: BaseRecord | null;
};

export interface DbContract {
  getAll<T extends BaseRecord>(collection: string): Promise<T[]>;
  /** Optional cursor-style page used by large database scans. */
  getPage?<T extends BaseRecord>(
    collection: string,
    offset: number,
    limit: number,
  ): Promise<T[]>;
  getById<T extends BaseRecord>(
    collection: string,
    id: string,
  ): Promise<T | null>;
  insert<T extends object>(
    collection: string,
    data: T,
  ): Promise<T & BaseRecord>;
  update<T extends object>(
    collection: string,
    id: string,
    data: T,
  ): Promise<T & BaseRecord>;
  remove(collection: string, id: string): Promise<void>;
  /** Optional ID-preserving write used by trusted database migration tools. */
  upsert?<T extends BaseRecord>(
    collection: string,
    record: T,
  ): Promise<T>;
  /**
   * Apply related stock, order, and cart changes as one all-or-nothing write.
   * Providers without transaction support must leave this method unavailable.
   */
  runAtomic?(
    operations: DbAtomicOperation[],
  ): Promise<DbAtomicChange[]>;
}
