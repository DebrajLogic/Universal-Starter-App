// SA-CONTROL-CENTER-APP-LOADING
// Keep the app details area steady while its settings are prepared.
export default function MiniAppOverviewLoading() {
  return (
    <main
      data-component-id="SA-CONTROL-CENTER-APP-LOADING"
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6"
    >
      <div className="h-4 w-28 animate-pulse rounded bg-color_3" />
      <div className="h-9 w-64 max-w-full animate-pulse rounded bg-color_3" />
      <div className="h-24 animate-pulse rounded-xl bg-color_2" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-40 animate-pulse rounded-xl bg-color_2" />
        <div className="h-40 animate-pulse rounded-xl bg-color_2" />
      </div>
      <span className="sr-only">Loading mini-app settings...</span>
    </main>
  );
}
