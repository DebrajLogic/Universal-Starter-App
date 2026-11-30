export function Overview() {
  const stats = [
    { label: "Mini-apps", value: "6", detail: "2 active today" },
    { label: "Platform users", value: "1,284", detail: "18 joined this week" },
    { label: "Database", value: "Healthy", detail: "Last checked just now" },
    { label: "Services", value: "5 / 5", detail: "All sample services online" },
  ];

  const activity = [
    { title: "Ecommerce mini-app", detail: "Status: Active" },
    { title: "New platform user", detail: "Joined 12 minutes ago" },
    { title: "Database backup", detail: "Completed today at 09:30" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-color_4">Platform overview</h2>
        <p className="mt-1 text-sm text-color_5">
          A quick look at the platform and its key services.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <section key={stat.label} className="rounded-xl border border-color_3 bg-color_1 p-4">
            <p className="text-xs font-medium text-color_5">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-color_4">{stat.value}</p>
            <p className="mt-1 text-xs text-color_5">{stat.detail}</p>
          </section>
        ))}
      </div>

      <section className="rounded-xl border border-color_3 bg-color_1">
        <div className="border-b border-color_3 px-4 py-3">
          <h3 className="text-sm font-semibold text-color_4">Recent activity</h3>
        </div>
        <div className="divide-y divide-color_3">
          {activity.map((item) => (
            <div key={item.title} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium text-color_4">{item.title}</span>
              <span className="text-xs text-color_5">{item.detail}</span>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-color_5">Prototype data only. No live services are connected.</p>
    </div>
  );
}
