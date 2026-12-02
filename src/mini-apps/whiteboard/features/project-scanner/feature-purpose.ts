// ============================================================================
// SA-WHITEBOARD-FEATURE-PROJECT-SCANNER
// Why this feature has its own home and what it owns.
// ============================================================================
// Owns the scan workflow and normalized scan results. Keep Node.js file reading in the support engine, not browser UI.
// Keep this feature independent. Its UI, types, and helpers belong here unless
// another feature truly reuses them. Do not add empty query or action files.
export {};
