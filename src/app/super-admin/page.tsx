import { redirect } from "next/navigation";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { Dashboard } from "@/MainApp/features/super-admin/dashboard/Dashboard";

// This route checks a server-side session stored in a local file.
// It must run as a blocking request instead of being instant-prerendered.
export const instant = false;

export default async function SuperAdminPage() {
  const currentUser = await localJsonAuth.getCurrentUser();

  if (currentUser?.role !== "super_admin") {
    redirect("/");
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-color_1 text-color_4">
      <Header brandName="Universal Starter App" />
      <main className="mx-auto flex min-h-0 w-full max-w-screen-2xl flex-1 overflow-hidden">
        <Dashboard />
      </main>
      <Footer />
    </div>
  );
}
