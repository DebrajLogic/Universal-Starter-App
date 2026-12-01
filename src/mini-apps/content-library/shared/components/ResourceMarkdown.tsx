"use client";

// =============================================================================
// RESOURCE MARKDOWN (Make long-form content easy to read and scan)
// =============================================================================
import type { ReactNode } from "react";

export type ResourceHeading = {
  id: string;
  title: string;
  level: number;
};

// Turn a heading into a stable link target for the reading guide.
function makeHeadingId(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Find headings once so readers can jump to the section they need.
export function getResourceHeadings(body: string): ResourceHeading[] {
  return body.split("\n").flatMap((line) => {
    const match = line.match(/^(#{1,3})\s+(.+)$/);

    if (!match) return [];

    const title = match[2].trim();

    return [{
      id: makeHeadingId(title),
      title,
      level: match[1].length,
    }];
  });
}

// Render bold, italic, and safe links without injecting raw HTML.
function renderInlineText(value: string): ReactNode[] {
  const parts = value.split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g,
  );

  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);

    if (link) {
      const safeUrl = /^https?:\/\//i.test(link[2]);

      return safeUrl ? (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-color_6 underline underline-offset-4"
        >
          {link[1]}
        </a>
      ) : (
        <span key={index}>{link[1]}</span>
      );
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    return <span key={index}>{part}</span>;
  });
}

// Turn simple Markdown lines into readable headings, lists, and paragraphs.
export function ResourceMarkdown({ body }: { body: string }) {
  const lines = body.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ordered" | "unordered" | null = null;

  // Close a list before another block starts so the content stays tidy.
  function flushList() {
    if (!listType || listItems.length === 0) return;

    const ListTag = listType === "ordered" ? "ol" : "ul";

    blocks.push(
      <ListTag
        key={"list-" + blocks.length}
        className="my-4 space-y-2 pl-6 text-sm leading-7 text-color_4"
      >
        {listItems.map((item, index) => (
          <li key={index}>{renderInlineText(item)}</li>
        ))}
      </ListTag>,
    );

    listItems = [];
    listType = null;
  }

  // Read each line as a small content block, not one hard-to-scan wall.
  lines.forEach((line, index) => {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const unordered = line.match(/^[-*]\s+(.+)$/);
    const ordered = line.match(/^\d+\.\s+(.+)$/);

    if (unordered || ordered) {
      const nextType = unordered ? "unordered" : "ordered";

      if (listType && listType !== nextType) flushList();

      listType = nextType;
      listItems.push((unordered || ordered)?.[1] || "");
      return;
    }

    flushList();

    if (!line.trim()) return;

    if (heading) {
      const title = heading[2].trim();
      const id = makeHeadingId(title);
      const className = heading[1].length === 1
        ? "mb-4 mt-8 text-2xl font-semibold tracking-tight text-color_4"
        : heading[1].length === 2
          ? "mb-3 mt-7 text-xl font-semibold text-color_4"
          : "mb-2 mt-6 text-lg font-semibold text-color_4";

      blocks.push(
        <h2 key={index} id={id} className={className}>
          {renderInlineText(title)}
        </h2>,
      );
      return;
    }

    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={index}
          className="my-4 border-l-2 border-color_6 pl-4 text-sm italic leading-7 text-color_5"
        >
          {renderInlineText(line.slice(2))}
        </blockquote>,
      );
      return;
    }

    blocks.push(
      <p key={index} className="my-4 text-sm leading-7 text-color_4 sm:text-base">
        {renderInlineText(line)}
      </p>,
    );
  });

  // Keep the final list when the content ends with a list item.
  flushList();

  return <div>{blocks}</div>;
}
