// ============================================================================
// SA-WHITEBOARD-FEATURE-ARCHITECTURE-MODEL
// Why this feature has its own home and what it owns.
// ============================================================================
// Owns the normalized architecture data model and stable IDs shared by the canvas, scanner, linter, and exporters.
// Keep this feature independent. Its UI, types, and helpers belong here unless
// another feature truly reuses them. Do not add empty query or action files.
export {};
