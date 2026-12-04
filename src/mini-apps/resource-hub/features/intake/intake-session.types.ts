// SA-GATHER-INTAKE-SESSION-TYPES
// Keep each writing session as one safe, reusable source document.
export type IntakeDocument = Record<string, unknown>;

export interface IntakeSessionRecord {
  id: string;
  userId: string;
  title: string;
  document: IntakeDocument;
  created_at?: string;
  updated_at: string;
}
