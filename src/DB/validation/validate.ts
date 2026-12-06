import { MINI_APP_VALIDATION_SCHEMAS } from "@/mini-apps/validation.generated";
import { z } from "zod";
import type { CollectionSchema } from "./types";

const diagnosticSchema: CollectionSchema = {
  collection: "diagnostics",
  insert: z.object({
    probe: z.string().trim().min(1).max(120),
    phase: z.enum(["created", "updated"]),
  }),
  update: z.object({
    phase: z.enum(["created", "updated"]).optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    probe: z.string().trim().min(1).max(120),
    phase: z.enum(["created", "updated"]),
    created_at: z.string().optional(),
  }),
};

// Unknown collections still get a safe structural Zod check.
// Mini-app collections use their own stricter schemas above. This fallback
// supports imported tables, temporary test tables, and generated Appwrite IDs.
const jsonValueSchema: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ])
);

const genericObjectSchema = z.record(z.string(), jsonValueSchema);

const genericCollectionSchema: CollectionSchema = {
  collection: "dynamic",
  insert: genericObjectSchema,
  update: genericObjectSchema,
  record: genericObjectSchema.refine(
    (record) => typeof record.id === "string" && record.id.trim().length > 0,
    { message: "A saved record must have a non-empty string ID.", path: ["id"] }
  ),
};

const schemas = new Map<string, CollectionSchema>();

for (const item of MINI_APP_VALIDATION_SCHEMAS) {
  if (schemas.has(item.collection)) {
    throw new Error('More than one Zod schema uses collection "' + item.collection + '".');
  }
  schemas.set(item.collection, item);
}

function getSchema(collection: string): CollectionSchema {
  if (collection === "diagnostics" || collection.startsWith("diag_")) return diagnosticSchema;
  const schema = schemas.get(collection);
  // A collection without an app-owned schema gets JSON-shape validation.
  // This keeps migrations working for imported and randomly named test tables.
  return schema ?? genericCollectionSchema;
}

function formatError(collection: string, error: { issues: Array<{ path: PropertyKey[]; message: string }> }, recordId?: string): Error {
  const details = error.issues.map((issue) => {
    const field = issue.path.map(String).join(".") || "record";
    return field + ": " + issue.message;
  });
  const recordLabel = recordId ? ' (record "' + recordId + '")' : "";
  return new Error(
    'Invalid data for "' + collection + '"' + recordLabel + ": " + details.join("; ")
  );
}

export function validateInsert(collection: string, data: unknown): unknown {
  const result = getSchema(collection).insert.safeParse(data);
  if (!result.success) throw formatError(collection, result.error, typeof (data as { id?: unknown })?.id === "string" ? (data as { id: string }).id : undefined);
  return result.data;
}

export function validateUpdate(
  collection: string,
  existing: Record<string, unknown> | null,
  changes: unknown
): Record<string, unknown> {
  if (!existing) {
    throw new Error('Cannot update "' + collection + '": the record does not exist.');
  }

  const schema = getSchema(collection);
  const patch = schema.update.safeParse(changes);
  if (!patch.success) throw formatError(collection, patch.error, typeof existing.id === "string" ? existing.id : undefined);

  const merged = { ...existing, ...(patch.data as Record<string, unknown>) };
  const record = schema.record.safeParse(merged);
  if (!record.success) throw formatError(collection, record.error, typeof existing.id === "string" ? existing.id : undefined);
  return merged;
}

export function validateRecord(collection: string, data: unknown): Record<string, unknown> {
  const result = getSchema(collection).record.safeParse(data);
  if (!result.success) throw formatError(collection, result.error, typeof (data as { id?: unknown })?.id === "string" ? (data as { id: string }).id : undefined);
  return data as Record<string, unknown>;
}
