import { DashboardPlayground } from "@/MainApp/shared/components/dashboard/DashboardPlayground";
import { getDashboardLabData } from "../../features/dashboard/dashboard.queries";

export async function DashboardView() {
  const data = await getDashboardLabData();
  return <DashboardPlayground data={data} />;
}
