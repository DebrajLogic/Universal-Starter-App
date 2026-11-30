import { redirect } from "next/navigation";

// Main entry point for the new shared Ecommerce dashboard.
export default function DashboardRedirect() {
  redirect("/ecommerce/admin/dashboard");
}
