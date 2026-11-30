import { Playground } from "@/MainApp/shared/components/dashboard/Playground";
import { getDashboardLabData } from "../../features/dashboard/dashboard.queries";

export async function DashboardView() {
  const data = await getDashboardLabData();
  return <Playground data={data} />;
}
