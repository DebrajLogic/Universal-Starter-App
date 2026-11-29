import { Suspense } from "react";
import { notFound } from "next/navigation";
import { auth } from "@/MainApp/server";
import { DashboardLabPlayground } from "@/MainApp/shared/components/dashboard-lab/DashboardLabPlayground";

export default async function DashboardLabPage() {
  const user = await auth.getCurrentUser();

  // The lab is a private development surface, not a public dashboard route.
  if (user?.role !== "super_admin") notFound();

  return (
    <Suspense fallback={<div className="flex h-dvh items-center justify-center bg-color_1 text-sm text-color_5">Loading Dashboard Lab...</div>}>
      <DashboardLabPlayground />
    </Suspense>
  );
}
