"use client";

// =============================================================================
// SECTION: TYPES (Describe when the mobile backdrop is shown)
// =============================================================================

export type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Close the menu when the backdrop is tapped)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DASHBOARD-MOBILE-DRAWER
 * Keep this label in sync with the component's purpose.
 */
export function MobileDrawer({
  open,
  onClose,
}: MobileDrawerProps) {
  // Do not render the backdrop while the mobile menu is closed.
  if (!open) return null;

  return (
    <button
      data-component-id="SA-MOBILE-DRAWER"
      type="button"
      aria-label="Close navigation"
      onClick={onClose}
      className="
        fixed inset-0 z-40 bg-black/45 lg:hidden
      "
    />
  );
}
