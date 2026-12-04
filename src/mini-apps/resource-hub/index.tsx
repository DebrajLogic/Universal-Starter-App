import { notFound } from "next/navigation";
import { AuthGate } from "@/MainApp";
import { auth } from "@/MainApp/server";
import { getResourceHubData } from "./features/resources/resources.queries";
import { ResourceHubShell } from "./views/workspace/ResourceHubShell";

const VIEWS = ["overview", "inbox", "library", "collections", "notes", "favorites", "trash"] as const;
type ResourceHubViewName = typeof VIEWS[number];

// Resolve the requested tab and load records that belong to this signed-in user.
export default async function ResourceHubApp({ slug = [] }: { slug?: string[] }) {
  const activeView = (slug[0] || "overview") as ResourceHubViewName;
  if (slug.length > 1 || !VIEWS.includes(activeView)) notFound();

  const user = await auth.getCurrentUser();
  if (!user) {
    return (
      <AuthGate>
        <main className="flex min-h-[60vh] items-center justify-center bg-color_1 px-5 text-sm text-color_5">
          Checking your Resource Hub session...
        </main>
      </AuthGate>
    );
  }

  const data = await getResourceHubData(user.id);
  return <ResourceHubShell activeView={activeView} initialResources={data.resources} initialCollections={data.collections} userName={user.name} />;
}
