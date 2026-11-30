"use client";

// ============================================================================
// DEVELOPER SHELL
// Shared Super Admin controls shown inside every dashboard sidebar.
// ============================================================================
import { ComponentLabelsToggle } from "./ComponentLabels";
import { ShellFeaturesPanel, type ShellFeatureKey, type ShellFeatures } from "./ShellFeaturesPanel";

export function DeveloperShell({
  labelsEnabled,
  onToggleLabels,
  features,
  onToggleFeature,
}: {
  labelsEnabled: boolean;
  onToggleLabels: () => void;
  features: ShellFeatures;
  onToggleFeature: (key: ShellFeatureKey) => void;
}) {
  return (
    <section data-component-id="SA-DEVELOPER-SHELL">
      <ComponentLabelsToggle enabled={labelsEnabled} onToggle={onToggleLabels} />
      <ShellFeaturesPanel features={features} onToggleFeature={onToggleFeature} />
    </section>
  );
}
