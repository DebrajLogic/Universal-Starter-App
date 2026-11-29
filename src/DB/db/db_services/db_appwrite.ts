// ============================================================================
// APPWRITE DATABASE ADAPTER
// Location: src/DB/db/db_services/db_appwrite.ts
// Purpose: Implements the shared DbContract using Appwrite's server SDK.
// Important: This file is SERVER-ONLY. Never import it into client components.
// ============================================================================

import "server-only";

import { Client, Databases, ID, Query } from "node-appwrite";
import type { BaseRecord, DbContract } from "../db_contract";

// ============================================================================
// 1. APPWRITE CLIENT CACHE
// Reuses one connection during development and Next.js hot reload.
// ============================================================================

interface AppwriteCache {
  client: Client;
  databases: Databases;
}

declare global {
  // eslint-disable-next-line no-var
  var __appwriteDbCache: AppwriteCache | undefined;
}

// ============================================================================
// 2. CONNECTION SETUP
// Reads private environment variables and creates the Appwrite connection.
// The API key must never use a NEXT_PUBLIC_ prefix.
// ============================================================================

function getConnection(): AppwriteCache {
  if (globalThis.__appwriteDbCache) {
    return globalThis.__appwriteDbCache;
  }

  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;

  if (!endpoint || !projectId || !apiKey) {
    throw new Error(
      "Missing Appwrite environment variables. Check APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY."
    );
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const connection = {
    client,
    databases: new Databases(client),
  };

  globalThis.__appwriteDbCache = connection;

  return connection;
}

// ============================================================================
// 3. DATABASE AND ID VALIDATION
// Appwrite collection names in this contract are Appwrite Collection IDs.
// ============================================================================

function getDatabaseId(): string {
  const databaseId = process.env.APPWRITE_DATABASE_ID;

  if (!databaseId) {
    throw new Error("Missing APPWRITE_DATABASE_ID environment variable.");
  }

  return validateAppwriteId(databaseId, "Database ID");
}

function validateCollectionId(collectionId: string): string {
  return validateAppwriteId(collectionId, "Collection ID");
}

function validateAppwriteId(id: string, label: string): string {
  if (
    typeof id !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)
  ) {
    throw new Error(`Invalid Appwrite ${label}: ${id}`);
  }

  return id;
}

function validateDocumentId(documentId: string): string {
  return validateAppwriteId(documentId, "Document ID");
}

// ============================================================================
// 4. APPWRITE REQUEST HELPER
// Keeps connection handling in one place.
// Appwrite errors are passed through so callers can handle 404 and permissions.
// ============================================================================

async function execute<T>(
  operation: (databases: Databases) => Promise<T>
): Promise<T> {
  const { databases } = getConnection();
  return operation(databases);
}

// ============================================================================
// 5. DOCUMENT NORMALIZATION
// Converts Appwrite's $id and $createdAt into our shared record shape:
// { id, created_at }.
// Mini-apps never need to know Appwrite's internal field names.
// ============================================================================

function normalizeDocument<T extends BaseRecord>(document: unknown): T {
  if (
    typeof document !== "object" ||
    document === null ||
    Array.isArray(document)
  ) {
    throw new Error("Invalid Appwrite document returned.");
  }

  const record = document as Record<string, unknown>;
  const nativeId = record.$id ?? record.id;

  if (typeof nativeId !== "string") {
    throw new Error("Appwrite document does not contain a valid ID.");
  }

  const normalized: Record<string, unknown> = { ...record };

  delete normalized.$id;
  delete normalized.$collectionId;
  delete normalized.$databaseId;
  delete normalized.$permissions;
  delete normalized.$createdAt;
  delete normalized.$updatedAt;

  normalized.id = nativeId;
  normalized.created_at =
    typeof record.created_at === "string"
      ? record.created_at
      : typeof record.$createdAt === "string"
        ? record.$createdAt
        : undefined;

  return normalized as T;
}

// ============================================================================
// 6. PAYLOAD SANITIZATION
// Prevents mini-apps from overwriting IDs or Appwrite-managed metadata.
// Only normal document attributes are sent to Appwrite.
// ============================================================================

function sanitizePayload(
  data: Record<string, unknown>
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (
      key === "id" ||
      key === "_id" ||
      key === "$id" ||
      key === "created_at" ||
      key === "createdAt" ||
      key.startsWith("$") ||
      key.startsWith("_")
    ) {
      continue;
    }

    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,254}$/.test(key)) {
      throw new Error(`Invalid or unsafe Appwrite document field: ${key}`);
    }

    sanitized[key] = value;
  }

  return sanitized;
}

// ============================================================================
// 7. APPWRITE DATABASE ADAPTER
// Implements the exact shared DbContract used by every mini-app.
// ============================================================================

export const db_appwrite: DbContract = {
  // --------------------------------------------------------------------------
  // GET ALL
  // Loads every document, using pagination to avoid Appwrite's page-size cap.
  // --------------------------------------------------------------------------

  async getAll<T extends BaseRecord>(collection: string): Promise<T[]> {
    const databaseId = getDatabaseId();
    const collectionId = validateCollectionId(collection);

    return execute(async (databases) => {
      const records: T[] = [];
      const pageSize = 100;
      let offset = 0;

      while (true) {
        const response = await databases.listDocuments({
          databaseId,
          collectionId,
          queries: [Query.limit(pageSize), Query.offset(offset)],
        });

        records.push(
          ...response.documents.map((document) =>
            normalizeDocument<T>(document)
          )
        );

        if (response.documents.length < pageSize) {
          break;
        }

        offset += pageSize;
      }

      return records;
    });
  },

  // --------------------------------------------------------------------------
  // GET BY ID
  // Returns null when Appwrite reports that the document does not exist.
  // --------------------------------------------------------------------------

  async getById<T extends BaseRecord>(
    collection: string,
    id: string
  ): Promise<T | null> {
    const databaseId = getDatabaseId();
    const collectionId = validateCollectionId(collection);
    const documentId = validateDocumentId(id);

    try {
      return await execute(async (databases) => {
        const document = await databases.getDocument({
          databaseId,
          collectionId,
          documentId,
        });

        return normalizeDocument<T>(document);
      });
    } catch (error) {
      if ((error as { code?: number })?.code === 404) {
        return null;
      }

      throw error;
    }
  },

  // --------------------------------------------------------------------------
  // INSERT
  // Appwrite creates the document ID and system creation timestamp.
  // No created_at collection attribute is required.
  // --------------------------------------------------------------------------

  async insert<T extends Partial<BaseRecord>>(
    collection: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const collectionId = validateCollectionId(collection);
    const payload = sanitizePayload(data as Record<string, unknown>);

    return execute(async (databases) => {
      const created = await databases.createDocument({
        databaseId,
        collectionId,
        documentId: ID.unique(),
        data: payload,
      });

      const document = await databases.getDocument({
        databaseId,
        collectionId,
        documentId: created.$id,
      });

      return normalizeDocument<T & BaseRecord>(document);
    });
  },

  // --------------------------------------------------------------------------
  // UPDATE
  // Updates only supplied attributes. ID and created_at remain protected.
  // --------------------------------------------------------------------------

  async update<T extends object>(
    collection: string,
    id: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const collectionId = validateCollectionId(collection);
    const documentId = validateDocumentId(id);
    const payload = sanitizePayload(data as Record<string, unknown>);

    return execute(async (databases) => {
      const updated = await databases.updateDocument({
        databaseId,
        collectionId,
        documentId,
        data: payload,
      });

      return normalizeDocument<T & BaseRecord>(updated);
    });
  },

  // --------------------------------------------------------------------------
  // REMOVE
  // Deletes a document. Matches DbContract's Promise<void> return type.
  // --------------------------------------------------------------------------

  async remove(collection: string, id: string): Promise<void> {
    const databaseId = getDatabaseId();
    const collectionId = validateCollectionId(collection);
    const documentId = validateDocumentId(id);

    await execute(async (databases) => {
      await databases.deleteDocument({
        databaseId,
        collectionId,
        documentId,
      });
    });
  },
};

// ============================================================================
// 8. DEFAULT EXPORT
// ============================================================================

export default db_appwrite;
