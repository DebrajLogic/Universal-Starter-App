import type { LibraryResource } from "../content.types";

export function ContentCard({ item }: { item: LibraryResource }) {
  return (
    <article className="rounded-2xl border border-color_3 bg-color_2 p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-color_6">{item.type}</p>
      <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
      {item.description && <p className="mt-2 text-sm leading-6 text-color_5">{item.description}</p>}
      {item.tags?.length > 0 && <p className="mt-3 text-xs text-color_5">{item.tags.join(" · ")}</p>}
      {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-color_6 underline">Open resource</a>}
    </article>
  );
}
