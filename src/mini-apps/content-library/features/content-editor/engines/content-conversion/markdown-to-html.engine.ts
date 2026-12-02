// =============================================================================
// MARKDOWN-TO-HTML ENGINE (Turn saved writing into safe, editable blocks)
// =============================================================================
import { detectCodeLanguage } from "../../../../shared/engines/highlighting/highlighting.engine";
import { buildCodeBlockHtml } from "../code-block/code-block.engine";
import { escapeHtml } from "../../../../shared/utils/html";
import {
  isSafeImageSource,
  sanitizePastedHtml,
} from "../../resource-body-editor.utils";

export function inlineMarkdownToHtml(value: string): string {
  let html = escapeHtml(value);

  html = html.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  // Restore nested color and highlight spans one safe layer at a time.
  for (let pass = 0; pass < 8; pass += 1) {
    const restoredHtml = html.replace(
      /&lt;span style=&quot;(color|background-color):\s*(#[0-9a-f]{6})&quot;&gt;([\s\S]*?)&lt;\/span&gt;/gi,
      (_match, property: string, color: string, text: string) =>
        '<span style="' + property + ":" + color + '">' + text + "</span>",
    );

    if (restoredHtml === html) break;
    html = restoredHtml;
  }
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2">$1</a>',
  );
  html = html.replace(
    /&lt;code data-index-inline-code=&quot;true&quot;&gt;([\s\S]*?)&lt;\/code&gt;/g,
    "<code>$1</code>",
  );

  return html;
}

export function markdownToEditorHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^<pre\b[^>]*data-index-code-block="true"/i.test(line.trim())) {
      const htmlLines = [line];
      index += 1;

      while (
        index < lines.length &&
        !htmlLines.join("\n").includes("</pre>")
      ) {
        htmlLines.push(lines[index]);
        index += 1;
      }

      const safeHtml = sanitizePastedHtml(htmlLines.join("\n"));
      const parsed = new DOMParser().parseFromString(safeHtml, "text/html");
      const pre = parsed.body.querySelector("pre");
      const code = pre?.querySelector("code");
      const language = pre?.getAttribute("data-language") ||
        detectCodeLanguage(code?.textContent || "");
      blocks.push(
        buildCodeBlockHtml(
          code?.textContent || "",
          language,
          code?.innerHTML || "",
        ),
      );
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const requestedLanguage = line.slice(3).trim();
      const code: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }

      const codeText = code.join("\n");
      const language = requestedLanguage || detectCodeLanguage(codeText);
      blocks.push(buildCodeBlockHtml(codeText, language));
      index += 1;
      continue;
    }

    const image = line.match(
      /^!\[([^\]]*)\]\(([^)]+)\)(?:\{width=(\d{1,3})%\})?$/,
    );

    if (image && isSafeImageSource(image[2])) {
      const width = Math.min(100, Math.max(20, Number(image[3] || 100)));
      blocks.push(
        '<figure draggable="true" data-image-block="true" style="width:' +
          width +
          '%"><img src="' +
          escapeHtml(image[2]) +
          '" alt="' +
          escapeHtml(image[1]) +
          '" /><figcaption contenteditable="true">' +
          escapeHtml(image[1]) +
          "</figcaption></figure>",
      );
      index += 1;
      continue;
    }

    if (
      line.startsWith("|") &&
      index + 1 < lines.length &&
      /^\s*\|?\s*:?-{3,}/.test(lines[index + 1])
    ) {
      const tableLines = [line];
      index += 2;

      while (index < lines.length && lines[index].startsWith("|")) {
        tableLines.push(lines[index]);
        index += 1;
      }

      const rows = tableLines.map((row) =>
        row.split("|").slice(1, -1).map((cell) => cell.trim()),
      );
      const header = (rows[0] || []).map(
        (cell) => "<th>" + inlineMarkdownToHtml(cell) + "</th>",
      ).join("");
      const body = rows.slice(1).map((row) =>
        "<tr>" + row.map(
          (cell) => "<td>" + inlineMarkdownToHtml(cell) + "</td>",
        ).join("") + "</tr>",
      ).join("");

      blocks.push(
        "<table><thead><tr>" + header +
          "</tr></thead><tbody>" + body + "</tbody></table>",
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      const level = heading[1].length;
      blocks.push(
        "<h" + level + ">" +
          inlineMarkdownToHtml(heading[2]) +
          "</h" + level + ">",
      );
      index += 1;
      continue;
    }

    if (/^\s*([-*_])\1\1+\s*$/.test(line)) {
      blocks.push("<hr />");
      index += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];

      while (index < lines.length && lines[index].startsWith("> ")) {
        quoteLines.push(
          "<p>" + inlineMarkdownToHtml(lines[index].slice(2)) + "</p>",
        );
        index += 1;
      }

      blocks.push("<blockquote>" + quoteLines.join("") + "</blockquote>");
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        items.push(
          "<li>" +
            inlineMarkdownToHtml(lines[index].replace(/^\s*[-*+]\s+/, "")) +
            "</li>",
        );
        index += 1;
      }

      blocks.push("<ul>" + items.join("") + "</ul>");
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        items.push(
          "<li>" +
            inlineMarkdownToHtml(lines[index].replace(/^\s*\d+\.\s+/, "")) +
            "</li>",
        );
        index += 1;
      }

      blocks.push("<ol>" + items.join("") + "</ol>");
      continue;
    }

    const paragraph: string[] = [inlineMarkdownToHtml(line)];
    index += 1;

    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,3})\s+/.test(lines[index]) &&
      !lines[index].startsWith("> ") &&
      !lines[index].startsWith("```") &&
      !/^\s*[-*+]\s+/.test(lines[index]) &&
      !/^\s*\d+\.\s+/.test(lines[index])
    ) {
      paragraph.push(inlineMarkdownToHtml(lines[index]));
      index += 1;
    }

    blocks.push("<p>" + paragraph.join("<br />") + "</p>");
  }

  return blocks.join("") || "<p></p>";
}
