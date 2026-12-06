import { getDashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.queries";
import { EcommerceShell } from "@/mini-apps/ecommerce/views/shared/components/EcommerceShell";
import { DashboardClient } from "./Dashboard";

export async function Dashboard() {
  const data = await getDashboardLabData();
  return (
    <EcommerceShell slug={["admin", "dashboard"]} activeTitle="Admin dashboard" showDashboardFooter>
      <div className="h-full min-h-0">
        <DashboardClient data={data} />
      </div>
    </EcommerceShell>
  );
}
