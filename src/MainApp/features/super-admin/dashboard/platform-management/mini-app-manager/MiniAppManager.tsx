import type { ReactNode } from "react";
import { ManagerView } from "../../ManagerView";
import { MiniAppControlCenter } from "./MiniAppControlCenter";

export const MINI_APP_TABS = [
  { id: "apps-installed", label: "Installed Apps", value: "installed" },
  { id: "apps-registry", label: "App Registry", value: "registry" },
  { id: "apps-activity", label: "Activity", value: "activity" },
];

const CONTENT = {
  registry: {
    title: "Mini-app registry",
    description: "A placeholder for the platform app catalogue.",
    stats: [
      { label: "Available", value: "9", detail: "Sample catalogue" },
      { label: "Installed", value: "6", detail: "Sample total" },
    ],
    rows: [
      { label: "E-Commerce", value: "Installed" },
      { label: "Content Library", value: "Installed" },
      { label: "Booking", value: "Available" },
    ],
  },
  activity: {
    title: "Mini-app activity",
    description: "Recent sample events from mini-apps.",
    stats: [
      { label: "Events today", value: "248", detail: "Sample count" },
      { label: "Errors", value: "2", detail: "Sample count" },
    ],
    rows: [
      { label: "E-Commerce", value: "Healthy", status: "healthy" as const },
      { label: "Content Library", value: "Healthy", status: "healthy" as const },
      { label: "Blog", value: "Needs review", status: "warning" as const },
    ],
  },
};

type Props = {
  activeTab: string;
  onDrawerChange?: (content: ReactNode | null) => void;
};

export function MiniAppManager({ activeTab, onDrawerChange }: Props) {
  if (activeTab === "installed") return <MiniAppControlCenter onDrawerChange={onDrawerChange} />;
  return <ManagerView {...(CONTENT[activeTab as keyof typeof CONTENT] ?? CONTENT.registry)} />;
}
