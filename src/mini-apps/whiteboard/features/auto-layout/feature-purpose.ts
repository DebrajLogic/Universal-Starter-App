// ============================================================================
// SA-WHITEBOARD-FEATURE-AUTO-LAYOUT
// Why this feature has its own home and what it owns.
// ============================================================================
// Owns layout requests and graph preparation before the Dagre engine calculates node positions.
// Keep this feature independent. Its UI, types, and helpers belong here unless
// another feature truly reuses them. Do not add empty query or action files.
export {};
