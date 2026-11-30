"use client";

// ============================================================================
// DEVELOPER SHELL
// Small reusable tools shown in the dashboard's Developer sidebar group.
// ============================================================================
import { ComponentLabelsToggle } from "./ComponentLabels";

export function DeveloperShell({ labelsEnabled, onToggleLabels }: {
  labelsEnabled: boolean;
  onToggleLabels: () => void;
}) {
  return (
    <section data-component-id="SA-DEVELOPER-SHELL">
      <ComponentLabelsToggle enabled={labelsEnabled} onToggle={onToggleLabels} />
    </section>
  );
}
