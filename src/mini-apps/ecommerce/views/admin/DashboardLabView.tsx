import { DashboardPlayground } from "@/MainApp/shared/components/dashboard/DashboardPlayground";
import { getDashboardLabData } from "../../features/dashboard-lab/dashboard-lab.queries";

export async function DashboardLabView() {
  const data = await getDashboardLabData();
  return <DashboardPlayground data={data} />;
}
