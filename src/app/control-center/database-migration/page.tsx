import { redirect } from "next/navigation";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import DatabaseMigrationStudio from "./DatabaseMigrationStudio";

export const dynamic = "force-dynamic";

export default async function DatabaseMigrationPage() {
  const user = await localJsonAuth.getCurrentUser().catch(() => null);
  if (!user) redirect("/login?next=" + encodeURIComponent("/control-center/database-migration"));
  if (user.role !== "super_admin") redirect("/");
  return <DatabaseMigrationStudio />;
}
