"use client";

// =============================================================================
// SECTION: IMPORTS (Load the component label switch)
// =============================================================================

import { ComponentLabelsToggle } from "./ComponentLabels";

// =============================================================================
// SECTION: MAIN COMPONENT (Show developer tools in the sidebar)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-DEVELOPER-SHELL
 * Keep this label in sync with the component's purpose.
 */
export function DeveloperShell({
  labelsEnabled,
  onToggleLabels,
}: {
  labelsEnabled: boolean;
  onToggleLabels: () => void;
}) {
  return (
    <section data-component-id="SA-DEVELOPER-SHELL">
      <ComponentLabelsToggle
        enabled={labelsEnabled}
        onToggle={onToggleLabels}
      />
    </section>
  );
}
