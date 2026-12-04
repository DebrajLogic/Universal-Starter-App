// SA-GATHER-INTAKE-SESSION-SCHEMA
// Validate private intake sessions before they enter the workspace.
import { z } from "zod";

const documentSchema = z.record(z.string(), z.unknown());

export const IntakeSessionCreateSchema = z.object({
  title: z.string().trim().min(1).max(160).default("Untitled session"),
  document: documentSchema,
});

export const IntakeSessionUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  document: documentSchema.optional(),
});

export const IntakeSessionRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string().min(1).max(160),
  document: documentSchema,
  created_at: z.string().optional(),
  updated_at: z.string(),
});

export default {
  collection: "resource_hub_intake_sessions",
  insert: z.object({
    userId: z.string().min(1),
    title: z.string().min(1).max(160),
    document: documentSchema,
    updated_at: z.string(),
  }),
  update: z.object({
    title: z.string().min(1).max(160).optional(),
    document: documentSchema.optional(),
    updated_at: z.string().optional(),
  }),
  record: IntakeSessionRecordSchema,
};
