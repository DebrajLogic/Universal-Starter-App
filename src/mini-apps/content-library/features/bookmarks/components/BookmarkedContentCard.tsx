import type { LibraryResource } from "../../content/content.types";

export function BookmarkedContentCard({ item }: { item: LibraryResource }) {
  return (
    <article className="rounded-2xl border border-color_3 bg-color_2 p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-color_6">{item.type}</p>
      <h2 className="mt-2 text-lg font-semibold">{item.title}</h2>
      {item.description && <p className="mt-2 text-sm text-color_5">{item.description}</p>}
      {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-color_6 underline">Open resource</a>}
    </article>
  );
}
