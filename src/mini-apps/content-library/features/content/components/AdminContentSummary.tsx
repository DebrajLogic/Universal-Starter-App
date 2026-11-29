import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../content.types";

export function AdminContentSummary({ user, resources }: { user: AuthUser; resources: LibraryResource[] }) {
  return (
    <>
      <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
        <p className="text-sm font-semibold">Content inventory</p>
        <p className="mt-1 text-2xl font-bold">{resources.length}</p>
        <p className="text-sm text-color_5">Resources stored in MainApp</p>
      </div>
      <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
        <p className="text-sm font-semibold">Signed-in admin</p>
        <p className="mt-1 text-sm text-color_5">{user.name} · {user.email}</p>
        <p className="mt-4 inline-flex rounded-full border border-color_3 px-3 py-1 text-xs font-semibold uppercase">{user.role}</p>
      </div>
    </>
  );
}
