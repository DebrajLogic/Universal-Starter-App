// ============================================================================
// DASHBOARD TYPES
// Shared shapes used by the shell, navigation, and dashboard playground.
// ============================================================================
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type NavigationItem = {
  id: string;
  label: string;
  href?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
};

export type NavigationGroup = {
  label?: string;
  items: NavigationItem[];
};

export type SubTab = {
  id: string;
  label: string;
  value: string;
  href: string;
  icon?: LucideIcon;
};

// Ecommerce dashboard data now lives with the Ecommerce feature.
export type {
  DashboardLabData,
  DashboardLabOrderStatus,
  DashboardData,
  DashboardOrderStatus,
} from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
