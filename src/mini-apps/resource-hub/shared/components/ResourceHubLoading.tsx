// SA-RESOURCE-HUB-LOADING-SHELL
// Keep the workspace shape visible while the private data loads.
import { Skeleton } from "../../components/ui/skeleton";

export function ResourceHubLoading() {
  return (
    <div className="resource-hub-theme min-h-svh p-4 sm:p-8" data-component-id="SA-RESOURCE-HUB-LOADING-SHELL">
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[1,2,3,4].map((item) => <Skeleton key={item} className="h-28" />)}</div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1,2,3].map((item) => <Skeleton key={item} className="h-52" />)}</div>
      </div>
    </div>
  );
}