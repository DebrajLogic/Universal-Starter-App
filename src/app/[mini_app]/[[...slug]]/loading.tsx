// SA-MINI-APP-ROUTE-SKELETON
// Show a calm loading frame while a mini-app prepares its first screen.
export default function MiniAppRouteLoading() {
  return (
    <main
      data-component-id="SA-MINI-APP-ROUTE-SKELETON"
      className="min-h-[60vh] animate-pulse bg-color_1 px-4 py-8 sm:px-8"
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="h-8 w-48 rounded-lg bg-color_3" />
        <div className="h-4 w-72 max-w-full rounded bg-color_3" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 rounded-2xl bg-color_2" />
          <div className="h-36 rounded-2xl bg-color_2" />
          <div className="h-36 rounded-2xl bg-color_2" />
        </div>
      </div>
      <span className="sr-only">Loading mini-app...</span>
    </main>
  );
}
