// ============================================================================
// SA-WHITEBOARD-FEATURE-ARCHITECTURE-LINTER
// Why this feature has its own home and what it owns.
// ============================================================================
// Owns architecture rules, findings, confidence levels, and safe fix proposals. Never auto-fix when the correct change is unknown.
// Keep this feature independent. Its UI, types, and helpers belong here unless
// another feature truly reuses them. Do not add empty query or action files.
export {};
