import { Playground } from "@/MainApp/shared/components/dashboard/Playground";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { getDashboardLabData } from "../../features/dashboard/dashboard.queries";

export async function DashboardView() {
  const data = await getDashboardLabData();
  return (
    <EcommerceShell slug={["admin", "dashboard"]} activeTitle="Admin dashboard" showDashboardFooter>
      <div className="h-full min-h-0">
        <Playground data={data} />
      </div>
    </EcommerceShell>
  );
}
