import { redirect } from "next/navigation";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { SuperAdminDashboard } from "../SuperAdminDashboard";

export default async function SuperAdminPage() {
  const currentUser = await localJsonAuth.getCurrentUser();

  if (currentUser?.role !== "super_admin") {
    redirect("/");
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-color_1 text-color_4">
      <Header brandName="Universal Starter App" />
      <main className="mx-auto flex min-h-0 w-full max-w-screen-2xl flex-1 overflow-hidden px-4 py-4 sm:px-6 lg:px-8">
        <SuperAdminDashboard />
      </main>
      <Footer />
    </div>
  );
}
