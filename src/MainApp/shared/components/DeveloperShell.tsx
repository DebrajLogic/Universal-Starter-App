"use client";

// ============================================================================
// DEVELOPER SHELL
// Shared Super Admin controls shown inside every dashboard sidebar.
// ============================================================================
import { useState } from "react";
import { ComponentLabelsToggle } from "./ComponentLabels";
import { ShellFeaturesPanel, type ShellFeatureKey, type ShellFeatures } from "./ShellFeaturesPanel";

const DEFAULT_SHELL_FEATURES: ShellFeatures = {
  sidebar: true,
  header: true,
  navigation: true,
  mobileDrawer: true,
  collapsibleSidebar: false,
  breadcrumbs: true,
  subTabs: true,
  search: true,
  headerActions: true,
  sidebarTop: true,
  sidebarFooter: true,
  banner: true,
  rightDrawer: true,
  footer: true,
};

export function DeveloperShell({
  labelsEnabled,
  onToggleLabels,
  features,
  onToggleFeature,
}: {
  labelsEnabled: boolean;
  onToggleLabels: () => void;
  features?: ShellFeatures;
  onToggleFeature?: (key: ShellFeatureKey) => void;
}) {
  const [localFeatures, setLocalFeatures] = useState<ShellFeatures>(DEFAULT_SHELL_FEATURES);
  const activeFeatures = features ?? localFeatures;
  const toggleFeature = onToggleFeature ?? ((key: ShellFeatureKey) => {
    setLocalFeatures((current) => ({ ...current, [key]: !current[key] }));
  });

  return (
    <section data-component-id="SA-DEVELOPER-SHELL">
      <ComponentLabelsToggle enabled={labelsEnabled} onToggle={onToggleLabels} />
      <ShellFeaturesPanel features={activeFeatures} onToggleFeature={toggleFeature} />
    </section>
  );
}
