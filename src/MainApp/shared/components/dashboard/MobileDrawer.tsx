"use client";

// ============================================================================
// MOBILE DRAWER BACKDROP
// Closes the mobile navigation when the user taps outside the sidebar.
// ============================================================================
export type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
};

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  if (!open) return null;
  return <button data-component-id="SA-MOBILE-DRAWER" type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-40 bg-black/45 lg:hidden" />;
}
