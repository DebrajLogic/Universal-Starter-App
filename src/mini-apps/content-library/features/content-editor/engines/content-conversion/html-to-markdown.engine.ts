// =============================================================================
// HTML-TO-MARKDOWN ENGINE (Save editor changes in a portable format)
// =============================================================================
import { escapeHtml } from "../../../../shared/utils/html";
import { normalizeEditorColor } from "../../resource-body-editor.utils";

export function htmlToMarkdown(html: string): string {
  const root = document.createElement("div");
  root.innerHTML = html;

  function inline(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
    if (!(node instanceof HTMLElement)) return "";

    const content = Array.from(node.childNodes).map(inline).join("");

    if (node.tagName === "STRONG" || node.tagName === "B") {
      return "**" + content + "**";
    }
    if (node.tagName === "EM" || node.tagName === "I") {
      return "*" + content + "*";
    }
    if (node.tagName === "IMG") {
      const image = node as HTMLImageElement;
      return "![" + (image.alt || "") + "](" + image.src + ")";
    }
    if (node.tagName === "U") return "<u>" + content + "</u>";
    if (node.tagName === "SPAN") {
      const color = normalizeEditorColor(node.style.color);
      const highlight = normalizeEditorColor(node.style.backgroundColor);
      let styledContent = content;

      if (/^#[0-9a-f]{6}$/i.test(color)) {
        styledContent =
          '<span style="color:' + color.toUpperCase() + '">' +
          styledContent + "</span>";
      }

      if (/^#[0-9a-f]{6}$/i.test(highlight)) {
        styledContent =
          '<span style="background-color:' + highlight.toUpperCase() + '">' +
          styledContent + "</span>";
      }

      return styledContent;
    }
    if (node.tagName === "FONT") {
      const color = normalizeEditorColor(node.getAttribute("color") || "");
      return color
        ? '<span style="color:' + color + '">' + content + "</span>"
        : content;
    }
    if (node.tagName === "CODE") {
      const hasRichFormatting = Boolean(
        node.querySelector("strong, b, em, i, u, a, span[style]"),
      );
      return hasRichFormatting
        ? '<code data-index-inline-code="true">' + content + "</code>"
        : "`" + content + "`";
    }
    if (node.tagName === "BR") return "\n";

    if (node.tagName === "A") {
      const href = node.getAttribute("href") || "";
      return /^https?:\/\//i.test(href)
        ? "[" + content + "](" + href + ")"
        : content;
    }

    return content;
  }

  function block(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || "").trim();
    }
    if (!(node instanceof HTMLElement)) return "";

    const tag = node.tagName.toLowerCase();

    if (tag === "figure" || tag === "img") {
      const image = tag === "img"
        ? node as HTMLImageElement
        : node.querySelector("img");

      if (!image) return "";

      const source = image.getAttribute("src") || "";
      const alt = image.getAttribute("alt") || "";
      const figure = tag === "figure" ? node : image.parentElement;
      const parentWidth =
        figure?.parentElement?.getBoundingClientRect().width || 0;
      const pixelWidth =
        figure instanceof HTMLElement ? figure.offsetWidth : 0;
      const widthStyle =
        figure instanceof HTMLElement ? figure.style.width : "";
      const width = widthStyle.endsWith("%")
        ? Math.round(Number.parseFloat(widthStyle))
        : parentWidth && pixelWidth
          ? Math.round((pixelWidth / parentWidth) * 100)
          : 100;
      const safeWidth = Math.min(100, Math.max(20, width));
      const caption = tag === "figure"
        ? node.querySelector("figcaption")?.textContent?.trim()
        : "";

      return (
        "![" + (caption || alt) + "](" + source + ")" +
        (safeWidth < 100 ? "{width=" + safeWidth + "%}" : "")
      );
    }

    if (tag === "pre") {
      const code = node.querySelector("code");
      const languageClass = code?.className.match(
        /language-([a-z0-9_+-]+)/i,
      )?.[1];
      const language =
        node.getAttribute("data-language") ||
        code?.getAttribute("data-language") ||
        languageClass ||
        "";
      const content = (code?.textContent || node.textContent || "")
        .replace(/\n+$/, "");
      const fence = String.fromCharCode(96).repeat(3);
      const hasRichFormatting = Boolean(
        code?.querySelector("strong, b, em, i, u, a, span[style]"),
      );

      if (hasRichFormatting && code) {
        return (
          '<pre data-index-code-block="true" data-language="' +
          escapeHtml(language) +
          '"><code>' +
          code.innerHTML +
          "</code></pre>"
        );
      }

      return fence + language + "\n" + content + "\n" + fence;
    }

    if (/^h[1-3]$/.test(tag)) {
      return "#".repeat(Number(tag.slice(1))) + " " + inline(node);
    }

    if (tag === "blockquote") {
      return Array.from(node.children)
        .map((child) => inline(child))
        .join("\n")
        .split("\n")
        .map((line) => "> " + line)
        .join("\n");
    }

    if (tag === "ul" || tag === "ol") {
      return Array.from(node.children)
        .filter((child) => child.tagName === "LI")
        .map((child, index) => {
          const marker = tag === "ol" ? index + 1 + ". " : "- ";
          return marker + inline(child);
        })
        .join("\n");
    }

    if (tag === "hr") return "---";

    if (tag === "table") {
      const rows = Array.from(node.querySelectorAll("tr")).map((row) =>
        Array.from(row.children).map((cell) => cell.textContent || ""),
      );

      if (!rows.length) return "";

      const header = "| " + rows[0].join(" | ") + " |";
      const divider = "| " + rows[0].map(() => "---").join(" | ") + " |";
      const body = rows.slice(1).map(
        (row) => "| " + row.join(" | ") + " |",
      );

      return [header, divider, ...body].join("\n");
    }

    if (tag === "p") return inline(node);
    if (tag === "div") {
      return Array.from(node.childNodes).map(block).filter(Boolean).join("\n");
    }

    return inline(node);
  }

  return Array.from(root.childNodes)
    .map(block)
    .filter(Boolean)
    .join("\n\n")
    .trim();
}
