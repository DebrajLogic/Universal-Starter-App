import { connection } from "next/server";
import { redirect } from "next/navigation";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import MigrationStudio from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/data-migration/components/MigrationStudio";

export default async function DatabaseMigrationPage() {
  await connection();
  const user = await localJsonAuth.getCurrentUser().catch(() => null);
  if (!user) redirect("/login?next=" + encodeURIComponent("/control-center/database-migration"));
  if (user.role !== "super_admin") redirect("/");
  return <MigrationStudio />;
}
