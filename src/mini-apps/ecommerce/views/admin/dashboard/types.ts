export type DashboardTab =
  | "overview" | "products" | "store-orders" | "reviews" | "analytics"
  | "account-overview" | "account-orders" | "account-notifications" | "account-settings"
  | "developer-shell" | "developer-components" | "developer-navigation";

export type LabSubTab = { id: string; label: string; value: string; href: string };
