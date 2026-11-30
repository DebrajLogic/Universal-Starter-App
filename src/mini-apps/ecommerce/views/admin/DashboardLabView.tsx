import { DashboardLabPlayground } from "@/MainApp/shared/components/dashboard-lab/DashboardLabPlayground";
import { getDashboardLabData } from "../../features/dashboard-lab/dashboard-lab.queries";

export async function DashboardLabView() {
  const data = await getDashboardLabData();
  return <DashboardLabPlayground data={data} />;
}
