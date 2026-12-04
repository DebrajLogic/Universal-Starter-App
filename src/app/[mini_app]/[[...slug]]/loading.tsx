// SA-MINI-APP-ROUTE-LOADING
// Keep a calm loading frame visible while any mini-app route is prepared.
export default function MiniAppRouteLoading() {
  return (
    <main data-component-id="SA-MINI-APP-ROUTE-LOADING" role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10">
      <div className="w-full max-w-3xl animate-pulse space-y-4 motion-reduce:animate-none">
        <div className="h-6 w-40 rounded-lg bg-color_3" />
        <div className="h-24 rounded-2xl bg-color_2" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-28 rounded-xl bg-color_2" />
          <div className="h-28 rounded-xl bg-color_2" />
          <div className="h-28 rounded-xl bg-color_2" />
        </div>
        <span className="sr-only">Loading mini-app...</span>
      </div>
    </main>
  );
}