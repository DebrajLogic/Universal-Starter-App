import { redirect } from "next/navigation";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import DataManagerClient from "./DataManagerClient";

export const dynamic = "force-dynamic";

export default async function DataManagerPage() {
  const user = await localJsonAuth.getCurrentUser().catch(() => null);
  if (!user) redirect("/login?next=" + encodeURIComponent("/control-center/data-manager"));
  if (user.role !== "admin") redirect("/");

  return <DataManagerClient />;
}
