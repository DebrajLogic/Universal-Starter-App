"use client";

export type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
  className?: string;
  label?: string;
};

// ============================================================================
// MOBILE DRAWER BACKDROP
// This dim layer closes the mobile navigation when the user taps outside it.
// ============================================================================
export function MobileDrawer({ open, onClose, className = "", label = "Close dashboard navigation" }: MobileDrawerProps) {
  if (!open) return null;
  return <button type="button" aria-label={label} onClick={onClose} className={"fixed inset-0 z-40 bg-black/40 lg:hidden " + className} />;
}
