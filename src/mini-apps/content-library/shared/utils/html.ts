// =============================================================================
// HTML HELPERS (Keep text safe before it enters a browser page)
// =============================================================================

// Escape special characters before source text becomes HTML.
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
