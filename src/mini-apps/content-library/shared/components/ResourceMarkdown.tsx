"use client";

// =============================================================================
// RESOURCE MARKDOWN (Show rich writing as a clean, readable article)
// =============================================================================
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import {
  detectCodeLanguage,
  highlightCodeHtml,
  normalizeCodeLanguage,
} from "../engines/highlighting/highlighting.engine";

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

// Find real headings without mistaking code samples for article sections.
export function getResourceHeadings(body: string): ResourceHeading[] {
  let insideCode = false;

  return body.split("\n").flatMap((line) => {
    if (line.startsWith("```")) {
      insideCode = !insideCode;
      return [];
    }

    if (insideCode) return [];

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

// Accept web images and the compressed images saved inside a resource.
function isSafeResourceImageSource(source: string): boolean {
  return (
    /^https?:\/\//i.test(source) ||
    /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(source)
  );
}

// Render safe inline Markdown and only the two editor-approved text styles.
function renderInlineText(value: string): ReactNode[] {
  const styledOpen = /<span style="([^"]+)">/i.exec(value);

  if (styledOpen && styledOpen.index !== undefined) {
    const start = styledOpen.index;
    const tagPattern = /<\/?span(?:\s+style="[^"]*")?>/gi;
    tagPattern.lastIndex = start;
    let depth = 0;
    let closingEnd = -1;
    let tag: RegExpExecArray | null;

    while ((tag = tagPattern.exec(value))) {
      if (tag[0].startsWith("</")) {
        depth -= 1;
        if (depth === 0) {
          closingEnd = tagPattern.lastIndex;
          break;
        }
      } else {
        depth += 1;
      }
    }

    if (closingEnd > start) {
      const innerStart = start + styledOpen[0].length;
      const inner = value.slice(innerStart, closingEnd - 7);
      const safeStyle: CSSProperties = {};
      const color = styledOpen[1].match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6})\s*(?:;|$)/i);
      const highlight = styledOpen[1].match(/(?:^|;)\s*background-color:\s*(#[0-9a-f]{6})\s*(?:;|$)/i);

      if (color) safeStyle.color = color[1];
      if (highlight) safeStyle.backgroundColor = highlight[1];

      return [
        ...renderInlineText(value.slice(0, start)),
        <span key={"styled-" + start} style={safeStyle}>
          {renderInlineText(inner)}
        </span>,
        ...renderInlineText(value.slice(closingEnd)),
      ];
    }
  }

  const inlinePatternParts = [
    "!\\[[^\\]]*\\]\\([^)]+\\)",
    "\\x60[^\\x60]+\\x60",
    "\\*\\*[^*]+\\*\\*",
    "\\*[^*]+\\*",
    "\\[[^\\]]+\\]\\([^)]+\\)",
  ];
  const inlinePattern = new RegExp(
    "(" + inlinePatternParts.join("|") + ")",
    "g",
  );
  const parts = value.split(inlinePattern);

  return parts.map((part, index) => {
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

    if (image) {
      if (!isSafeResourceImageSource(image[2])) {
        return <span key={index}>[Image link unavailable]</span>;
      }

      return (
        <img
          key={index}
          src={image[2]}
          alt={image[1]}
          className={[
            "mx-1 inline-block max-h-80 max-w-full rounded-lg",
            "align-middle",
          ].join(" ")}
        />
      );
    }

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

    if (part.startsWith("\x60") && part.endsWith("\x60")) {
      return (
        <code
          key={index}
          className="rounded bg-color_3 px-1.5 py-0.5 font-mono text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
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

// Give code samples a copy action without changing the article text.
function ResourceCodeBlock({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  // Show a short confirmation after the reader copies a code sample.
  const [copied, setCopied] = useState(false);
  const resolvedLanguage = normalizeCodeLanguage(
    language.trim() || detectCodeLanguage(code),
  );
  // The shared highlighter escapes source text before adding safe token spans.
  const highlightedCode = highlightCodeHtml(code, resolvedLanguage);

  // Copy only the code, not the language label or toolbar.
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <div
        data-inspector-name="INDEX-SHARED-RESOURCE-CODE-BLOCK"
        data-component="ResourceCodeBlock"
        className={[
          "resource-code-block my-6 overflow-hidden rounded-2xl border",
          "border-color_3 bg-color_1",
        ].join(" ")}
      >
        <div
          className={[
            "flex items-center justify-between gap-3 border-b",
            "border-color_3 px-4 py-2",
          ].join(" ")}
        >
          <span
            className="text-xs font-semibold uppercase tracking-wide text-color_5"
          >
            {resolvedLanguage === "text" ? "Code" : resolvedLanguage}
          </span>
          <button
            type="button"
            onClick={() => void copyCode()}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg px-2 py-1",
              "text-xs text-color_5 hover:bg-color_3 hover:text-color_4",
            ].join(" ")}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto p-4 text-sm leading-6 text-color_4">
          <code
            className={"hljs language-" + resolvedLanguage + " font-mono"}
            dangerouslySetInnerHTML={{ __html: highlightedCode }}
          />
        </pre>
      </div>
      <style jsx global>{`
        .resource-code-block .hljs-keyword,
        .resource-code-block .hljs-selector-tag,
        .resource-code-block .hljs-literal { color: #C084FC; }
        .resource-code-block .hljs-string,
        .resource-code-block .hljs-regexp,
        .resource-code-block .hljs-template-tag { color: #86EFAC; }
        .resource-code-block .hljs-number { color: #FCA5A5; }
        .resource-code-block .hljs-comment,
        .resource-code-block .hljs-quote {
          color: #94A3B8;
          font-style: italic;
        }
        .resource-code-block .hljs-tag,
        .resource-code-block .hljs-name,
        .resource-code-block .hljs-attr { color: #67E8F9; }
        .resource-code-block .hljs-built_in,
        .resource-code-block .hljs-builtin-name { color: #FDE68A; }
        .resource-code-block .hljs-type,
        .resource-code-block .hljs-title.class_ { color: #67E8F9; }
        .resource-code-block .hljs-title.function_,
        .resource-code-block .hljs-title.function,
        .resource-code-block .hljs-function { color: #93C5FD; }
        .resource-code-block .hljs-property,
        .resource-code-block .hljs-attribute { color: #FCD34D; }
        .resource-code-block .hljs-operator,
        .resource-code-block .hljs-punctuation,
        .resource-code-block .hljs-symbol,
        .resource-code-block .hljs-bullet { color: #F9A8D4; }
        .resource-code-block .hljs-meta,
        .resource-code-block .hljs-variable,
        .resource-code-block .hljs-template-variable,
        .resource-code-block .hljs-params { color: #FDBA74; }
        .resource-code-block .hljs-selector-class,
        .resource-code-block .hljs-selector-id,
        .resource-code-block .hljs-selector-pseudo,
        .resource-code-block .hljs-doctag { color: #C4B5FD; }
        .resource-code-block .hljs-section,
        .resource-code-block .hljs-subst { color: #FDE68A; }
      `}</style>
    </>
  );
}

// Show an image at the size chosen while writing the resource.
function ResourceImage({
  source,
  alt,
  width,
}: {
  source: string;
  alt: string;
  width: number;
}) {
  // Keep a useful link when an external image host blocks the image.
  const [failed, setFailed] = useState(false);

  // Do not render image sources that could run active content.
  if (!isSafeResourceImageSource(source)) {
    return (
      <span className="my-5 block text-sm text-color_5">
        Image link unavailable.
      </span>
    );
  }

  if (failed) {
    return (
      <a
        href={source}
        target="_blank"
        rel="noreferrer"
        className={[
          "my-5 inline-flex items-center gap-2 text-sm",
          "text-color_6 underline",
        ].join(" ")}
      >
        Image could not load. Open the image <ExternalLink size={14} />
      </a>
    );
  }

  return (
    <figure
      data-inspector-name="INDEX-SHARED-RESOURCE-IMAGE"
      data-component="ResourceImage"
      className="my-7"
      style={{ width: width + "%", maxWidth: "100%" }}
    >
      <img
        src={source}
        alt={alt}
        onError={() => setFailed(true)}
        className="block h-auto w-full rounded-xl"
      />
      {alt && (
        <figcaption className="mt-2 text-center text-xs leading-5 text-color_5">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

// Turn Markdown lines into headings, images, tables, lists, and paragraphs.
export function ResourceMarkdown({ body }: { body: string }) {
  const lines = body.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ordered" | "unordered" | null = null;

  // Close a list before another block starts so the page stays tidy.
  function flushList() {
    if (!listType || listItems.length === 0) return;

    const ListTag = listType === "ordered" ? "ol" : "ul";

    blocks.push(
      <ListTag
        key={"list-" + blocks.length}
        className="my-5 space-y-2 pl-6 text-base leading-8 text-color_4"
      >
        {listItems.map((item, index) => (
          <li key={index}>{renderInlineText(item)}</li>
        ))}
      </ListTag>,
    );

    listItems = [];
    listType = null;
  }

  // Read each line as a content block, not one hard-to-scan wall.
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line.trim()) {
      flushList();
      continue;
    }

    if (line.startsWith("```")) {
      flushList();

      const language = line.slice(3).trim();
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }

      blocks.push(
        <ResourceCodeBlock
          key={"code-" + index}
          code={codeLines.join("\n")}
          language={language}
        />,
      );
      continue;
    }

    const image = line.match(
      /^!\[([^\]]*)\]\(([^)]+)\)(?:\{width=(\d{1,3})%\})?$/,
    );

    if (image) {
      flushList();
      const width = Math.min(100, Math.max(20, Number(image[3] || 100)));

      blocks.push(
        <ResourceImage
          key={"image-" + index}
          source={image[2]}
          alt={image[1]}
          width={width}
        />,
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const unordered = line.match(/^[-*+]\s+(.+)$/);
    const ordered = line.match(/^\d+\.\s+(.+)$/);

    if (unordered || ordered) {
      const nextType = unordered ? "unordered" : "ordered";

      if (listType && listType !== nextType) flushList();

      listType = nextType;
      listItems.push((unordered || ordered)?.[1] || "");
      continue;
    }

    flushList();

    if (/^\s*([-*_])\1\1+\s*$/.test(line)) {
      blocks.push(
        <hr key={index} className="my-8 border-color_3" />,
      );
      continue;
    }

    if (heading) {
      const title = heading[2].trim();
      const id = makeHeadingId(title);
      const className = heading[1].length === 1
        ? "mb-4 mt-10 text-3xl font-semibold tracking-tight text-color_4"
        : heading[1].length === 2
          ? "mb-3 mt-9 text-2xl font-semibold text-color_4"
          : "mb-2 mt-7 text-xl font-semibold text-color_4";

      blocks.push(
        <h2 key={index} id={id} className={className}>
          {renderInlineText(title)}
        </h2>,
      );
      continue;
    }

    if (line.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={index}
          className={[
            "my-6 border-l-3 border-color_6 pl-5 text-base",
            "italic leading-8 text-color_5",
          ].join(" ")}
        >
          {renderInlineText(line.slice(2))}
        </blockquote>,
      );
      continue;
    }

    if (line.startsWith("|") && index + 1 < lines.length &&
      /^\s*\|?\s*:?-{3,}/.test(lines[index + 1])) {
      const tableLines = [line];
      index += 2;

      while (index < lines.length && lines[index].startsWith("|")) {
        tableLines.push(lines[index]);
        index += 1;
      }
      index -= 1;

      const cells = tableLines.map((row) =>
        row.split("|").slice(1, -1).map((cell) => cell.trim()),
      );

      blocks.push(
        <div key={"table-" + index} className="my-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                {(cells[0] || []).map((cell, cellIndex) => (
                  <th
                    key={cellIndex}
                    className={[
                      "border border-color_3 bg-color_1 px-3 py-2",
                      "font-semibold",
                    ].join(" ")}
                  >
                    {renderInlineText(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cells.slice(1).map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className="border border-color_3 px-3 py-2"
                    >
                      {renderInlineText(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    blocks.push(
      <p key={index} className="my-5 text-base leading-8 text-color_4">
        {renderInlineText(line)}
      </p>,
    );
  }

  // Keep the final list when the article ends with list items.
  flushList();

  return (
    <div
      data-inspector-name="INDEX-SHARED-RESOURCE-MARKDOWN"
      data-component="ResourceMarkdown"
    >
      {blocks}
    </div>
  );
}
