"use client";

// =============================================================================
// RESOURCE BODY EDITOR (Let writers create content without fighting the tools)
// =============================================================================
import { useEffect, useRef, useState } from "react";
import type {
  ClipboardEvent,
  DragEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  Bold,
  Code2,
  Download,
  FileUp,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";

type ResourceBodyEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

const MAX_BODY_LENGTH = 750000;
const IMAGE_LIMIT_BYTES = 140000;
const EDITOR_PLACEHOLDER =
  "Start writing… Paste text, code, links, or images. Type / for blocks.";
const DEFAULT_EDITOR_MESSAGE =
  "Paste Markdown, code, links, or images. Drag images to move them.";
const ACCEPTED_IMPORT_TYPES = [
  ".md", ".markdown", ".txt", ".html", ".htm", ".json", ".csv", ".tsv",
  ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mdx", ".py", ".css",
  ".sql", ".sh", ".yaml", ".yml", ".xml", ".java", ".go", ".rs", ".php",
  ".rb", ".swift", ".kt", ".c", ".cpp", ".h", ".cs", ".vue", ".svelte",
  ".toml", ".ini", ".graphql", "image/*",
].join(",");

// =============================================================================
// MARKDOWN HELPERS (Keep saved content portable and easy to reuse)
// =============================================================================

// Escape pasted text before it becomes part of the editable page.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Convert common Markdown marks into HTML the writing page can edit.
function inlineMarkdownToHtml(value: string): string {
  let html = escapeHtml(value);

  html = html.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2">$1</a>',
  );

  return html;
}

// Turn Markdown into editable blocks when a writer pastes or imports it.
function markdownToEditorHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const language = escapeHtml(line.slice(3).trim());
      const code: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }

      blocks.push(
        '<pre data-language="' + language + '"><code>' +
          escapeHtml(code.join("\n")) +
          "</code></pre>",
      );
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

// Turn edited HTML back into Markdown so older resources stay compatible.
function htmlToMarkdown(html: string): string {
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
    if (node.tagName === "CODE") return "`" + content + "`";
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

// Recognize Markdown so pasted content becomes real headings and lists.
function looksLikeMarkdown(value: string): boolean {
  const hasMarkdownBlock =
    /(^#{1,3}\s|^>\s|^[-*+]\s|^\d+\.\s|\x60{3}|^---$|!\[)/m.test(value);
  const hasTableRow = /^\s*\|.+\|\s*$/m.test(value);

  return hasMarkdownBlock || hasTableRow;
}

// Recognize direct image links, including common Google image hosts.
function looksLikeImageUrl(value: string): boolean {
  return (
    /^https?:\/\//i.test(value) &&
    (
      /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(value) ||
      /\.(googleusercontent|gstatic)\.com\//i.test(value)
    )
  );
}

// Accept safe web images and compressed images saved inside a resource.
function isSafeImageSource(value: string): boolean {
  const isWebImage = /^https?:\/\//i.test(value);
  const isSmallEmbeddedImage =
    value.length <= IMAGE_LIMIT_BYTES * 2 &&
    /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value);

  return isWebImage || isSmallEmbeddedImage;
}

// Keep copied formatting while stripping scripts and unsafe pasted attributes.
function sanitizePastedHtml(value: string): string {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const allowedTags = new Set([
    "a", "b", "blockquote", "br", "code", "div", "em", "figcaption",
    "figure", "h1", "h2", "h3", "hr", "i", "img", "li", "ol", "p",
    "pre", "strong", "table", "tbody", "td", "th", "thead", "tr",
    "u", "ul",
  ]);
  const blockedTags = new Set([
    "iframe", "object", "embed", "script", "style", "svg", "math",
    "template",
  ]);

  function cleanNode(node: Node): Node[] {
    if (node.nodeType === Node.TEXT_NODE) {
      return [parsed.createTextNode(node.textContent || "")];
    }

    if (!(node instanceof HTMLElement)) return [];

    const tag = node.tagName.toLowerCase();

    if (blockedTags.has(tag)) return [];

    if (!allowedTags.has(tag)) {
      return Array.from(node.childNodes).flatMap(cleanNode);
    }

    const clean = parsed.createElement(tag);

    if (tag === "a") {
      const href = node.getAttribute("href") || "";

      if (/^https?:\/\//i.test(href)) clean.setAttribute("href", href);
    }

    if (tag === "img") {
      const source = node.getAttribute("src") || "";

      if (!isSafeImageSource(source)) return [];

      clean.setAttribute("src", source);
      clean.setAttribute("alt", node.getAttribute("alt") || "");

      // Give copied images the same resize and move controls as added images.
      if (node.parentElement?.tagName.toLowerCase() !== "figure") {
        const figure = parsed.createElement("figure");
        figure.setAttribute("draggable", "true");
        figure.setAttribute("data-image-block", "true");
        figure.style.width = "100%";
        figure.appendChild(clean);

        const alt = node.getAttribute("alt") || "";

        if (alt) {
          const caption = parsed.createElement("figcaption");
          caption.setAttribute("contenteditable", "true");
          caption.textContent = alt;
          figure.appendChild(caption);
        }

        return [figure];
      }
    }

    if (tag === "figure") {
      clean.setAttribute("draggable", "true");
      clean.setAttribute("data-image-block", "true");
      const width = node.style.width.match(/^(\d{1,3})%$/);

      if (width) {
        clean.style.width = Math.min(
          100,
          Math.max(20, Number(width[1])),
        ) + "%";
      }
    }

    if (tag === "figcaption") {
      clean.setAttribute("contenteditable", "true");
    }

    if (tag === "pre") {
      const code = node.querySelector("code");
      const language = (
        node.getAttribute("data-language") ||
        code?.className.match(/language-([a-z0-9_+-]+)/i)?.[1] ||
        ""
      ).trim();

      if (/^[a-z0-9_+-]{1,30}$/i.test(language)) {
        clean.setAttribute("data-language", language);
      }
    }

    if (tag === "code") {
      const language = node.className.match(
        /language-([a-z0-9_+-]+)/i,
      )?.[1];

      if (language) clean.className = "language-" + language;
    }

    Array.from(node.childNodes).forEach((child) => {
      cleanNode(child).forEach((safeChild) => clean.appendChild(safeChild));
    });

    return [clean];
  }

  return Array.from(parsed.body.childNodes)
    .flatMap(cleanNode)
    .map((node) => {
      if (node instanceof HTMLElement) return node.outerHTML;
      const wrapper = parsed.createElement("div");
      wrapper.appendChild(node);
      return wrapper.innerHTML;
    })
    .join("");
}

// Recognize source code when the clipboard has no code-block markup.
function looksLikeCode(value: string): boolean {
  const lines = value.split("\n").filter((line) => line.trim());
  const codeStarts = [
    /(^|\n)\s*(import |export |const |let |var )/i,
    /(^|\n)\s*(function |return |class |def |async |await )/i,
    /(^|\n)\s*(interface |type |enum |namespace |package |using )/i,
    /(^|\n)\s*(SELECT |CREATE TABLE|#include|fn |func )/i,
    /(^|\n)\s*(public |private |protected |from |print\()/i,
  ];
  const hasCodeStart = codeStarts.some((pattern) => pattern.test(value));

  return lines.length >= 2 && hasCodeStart && /[{};()]|=>/.test(value);
}

// Compress dropped images so they fit inside a resource record.
async function prepareImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / bitmap.width, 1200 / bitmap.height);

  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("This image could not be prepared.");

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let quality = 0.82;
  let blob: Blob | null = null;

  while (quality >= 0.42) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    if (blob && blob.size <= IMAGE_LIMIT_BYTES) break;
    quality -= 0.1;
  }

  if (!blob || blob.size > IMAGE_LIMIT_BYTES) {
    throw new Error("This image is too large. Try a smaller image.");
  }

  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("This image could not be read."));
    reader.readAsDataURL(blob as Blob);
  });
}

// =============================================================================
// EDITOR UI (Keep writing, formatting, and importing on one page)
// =============================================================================

export function ResourceBodyEditor({
  value,
  onChange,
}: ResourceBodyEditorProps) {
  // Keep the editable page mounted so the cursor never jumps while typing.
  const editorRef = useRef<HTMLDivElement>(null);

  // Remember the last value so normal typing does not reset the page.
  const lastValueRef = useRef(value);

  // Keep the last cursor spot when a writer opens the image or file picker.
  const savedRangeRef = useRef<Range | null>(null);

  // Track an image while the writer moves it to another place.
  const draggedImageRef = useRef<HTMLElement | null>(null);

  // Track touch and mouse resizing so image sizes stay saved in the article.
  const imageResizeRef = useRef<{
    figure: HTMLElement;
    pointerId: number;
    startX: number;
    startWidth: number;
    parentWidth: number;
  } | null>(null);

  // Load the first draft before React starts syncing later edits.
  const hasInitializedRef = useRef(false);

  // Let writers import files without leaving the writing page.
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep quiet feedback beside the writing tools.
  const [message, setMessage] = useState("");
  const [showInsertMenu, setShowInsertMenu] = useState(false);

  // Load saved content once, then replace only for an outside change.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (!hasInitializedRef.current || value !== lastValueRef.current) {
      editor.innerHTML = markdownToEditorHtml(value);
      lastValueRef.current = value;
      hasInitializedRef.current = true;
    }
  }, [value]);

  // Remember the cursor so toolbar actions keep the right insertion point.
  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();

    if (!editor || !selection?.rangeCount) return;

    const range = selection.getRangeAt(0);

    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }

  // Save the current page as Markdown after each meaningful edit.
  function syncValue() {
    const editor = editorRef.current;
    if (!editor) return;

    // Save each image at its real displayed width, not its old inline width.
    editor.querySelectorAll<HTMLElement>(
      'figure[data-image-block="true"]',
    ).forEach((figure) => {
      const parentWidth =
        figure.parentElement?.getBoundingClientRect().width || 0;
      const displayedWidth = figure.getBoundingClientRect().width;

      if (parentWidth > 0 && displayedWidth > 0) {
        const width = Math.min(
          100,
          Math.max(20, Math.round((displayedWidth / parentWidth) * 100)),
        );
        figure.style.width = width + "%";
      }
    });

    const nextValue = htmlToMarkdown(editor.innerHTML);

    if (nextValue.length > MAX_BODY_LENGTH) {
      setMessage("This resource is too large. Remove a large image or file.");
      return;
    }

    lastValueRef.current = nextValue;
    onChange(nextValue);
  }

  // Insert a block at the cursor without opening another form.
  function insertHtmlAtCursor(html: string) {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();

    const selection = window.getSelection();
    let range = selection?.rangeCount ? selection.getRangeAt(0) : null;

    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = savedRangeRef.current;
    }

    if (!range || !editor.contains(range.commonAncestorContainer)) {
      editor.insertAdjacentHTML("beforeend", html);
      syncValue();
      return;
    }

    range.deleteContents();
    const fragment = range.createContextualFragment(html);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);

    if (lastNode) {
      range.setStartAfter(lastNode);
      range.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(range);
      savedRangeRef.current = range.cloneRange();
    }

    syncValue();
  }

  // Compress and insert an image without opening a separate editing form.
  async function addDroppedImage(file: File) {
    try {
      const source = await prepareImage(file);
      const alt = file.name.replace(/\.[^.]+$/, "");

      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(source) + '" alt="' +
          escapeHtml(alt) + '" />' +
          '<figcaption contenteditable="true">' +
          escapeHtml(alt) +
          "</figcaption></figure>",
      );
      setMessage(file.name + " added to the page.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be added.",
      );
    }
  }

  // Apply a familiar writing action and return the cursor to the page.
  function runCommand(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    syncValue();
  }

  // Turn a direct image link or Markdown paste into real content blocks.
  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const clipboard = event.clipboardData;
    const html = clipboard.getData("text/html");
    const plainText = clipboard.getData("text/plain").trim();
    const pastedImage = Array.from(clipboard.items).find((item) =>
      item.type.startsWith("image/"),
    )?.getAsFile();

    if (pastedImage) {
      event.preventDefault();
      void addDroppedImage(pastedImage);
      return;
    }

    if (looksLikeImageUrl(plainText) && !/<img\b/i.test(html)) {
      event.preventDefault();
      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(plainText) + '" alt="" />' +
          "<figcaption contenteditable=\"true\"></figcaption></figure>",
      );
      return;
    }

    const clipboardHasCodeBlock = /<pre\b|<code\b/i.test(html);

    if (!clipboardHasCodeBlock && looksLikeMarkdown(plainText)) {
      event.preventDefault();
      insertHtmlAtCursor(markdownToEditorHtml(plainText));
      return;
    }

    if (!clipboardHasCodeBlock && looksLikeCode(plainText)) {
      event.preventDefault();
      const fence = String.fromCharCode(96).repeat(3);
      insertHtmlAtCursor(
        markdownToEditorHtml(fence + "text\n" + plainText + "\n" + fence),
      );
      return;
    }

    // Keep rich text and code formatting, but remove unsafe pasted HTML.
    if (html) {
      event.preventDefault();
      const safeHtml = sanitizePastedHtml(html);

      if (safeHtml) {
        insertHtmlAtCursor(safeHtml);
      } else if (plainText) {
        insertHtmlAtCursor(markdownToEditorHtml(plainText));
      }

      return;
    }

    // Let the browser preserve plain text when no rich HTML is available.
    window.setTimeout(syncValue, 0);
  }

  // Put the cursor where an image is dropped before preparing the file.
  function placeCursorAtDropPoint(x: number, y: number) {
    const browserDocument = document as Document & {
      caretRangeFromPoint?: (left: number, top: number) => Range | null;
    };
    const range = browserDocument.caretRangeFromPoint?.(x, y);
    const editor = editorRef.current;

    if (!range || !editor?.contains(range.commonAncestorContainer)) return;

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRangeRef.current = range.cloneRange();
  }

  // Find the top-level writing block under the pointer.
  function getTopLevelEditorBlock(target: HTMLElement): HTMLElement | null {
    const editor = editorRef.current;
    if (!editor || !editor.contains(target)) return null;

    let block = target;

    while (block.parentElement && block.parentElement !== editor) {
      block = block.parentElement;
    }

    return block.parentElement === editor ? block : null;
  }

  // Start resizing from the visible corner handle on mouse or touch screens.
  function handleImageResizeStart(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    const figure = target.closest<HTMLElement>(
      'figure[data-image-block="true"]',
    );
    const editor = editorRef.current;

    if (!figure || !editor?.contains(figure)) return;

    const bounds = figure.getBoundingClientRect();
    const isResizeCorner =
      event.clientX >= bounds.right - 28 &&
      event.clientY >= bounds.bottom - 28;

    if (!isResizeCorner) return;

    const parentWidth =
      figure.parentElement?.getBoundingClientRect().width || 0;
    if (!parentWidth) return;

    event.preventDefault();
    event.stopPropagation();
    figure.draggable = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    imageResizeRef.current = {
      figure,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: bounds.width,
      parentWidth,
    };
  }

  // Match the image width to the pointer while the writer drags the handle.
  function handleImageResizeMove(event: ReactPointerEvent<HTMLDivElement>) {
    const resize = imageResizeRef.current;

    if (!resize || resize.pointerId !== event.pointerId) return;

    event.preventDefault();

    const nextWidth = Math.min(
      100,
      Math.max(
        20,
        ((resize.startWidth + event.clientX - resize.startX) /
          resize.parentWidth) *
          100,
      ),
    );

    resize.figure.style.width = Math.round(nextWidth) + "%";
  }

  // Save the new image width as soon as the writer releases the handle.
  function handleImageResizeEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const resize = imageResizeRef.current;

    if (!resize || resize.pointerId !== event.pointerId) return;

    resize.figure.draggable = true;
    imageResizeRef.current = null;
    syncValue();
  }

  // Start moving an image block without changing its saved content.
  function handleDragStart(event: DragEvent<HTMLDivElement>) {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    const imageBlock = target.closest<HTMLElement>(
      'figure[data-image-block="true"]',
    );

    if (!imageBlock || !editorRef.current?.contains(imageBlock)) return;

    draggedImageRef.current = imageBlock;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-index-image-block", "move");
  }

  // Clear the move marker when the writer releases an image.
  function handleDragEnd() {
    draggedImageRef.current = null;
  }

  // Handle image moves, image files, and image links dropped into the page.
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    const editor = editorRef.current;
    const draggedImage = draggedImageRef.current;
    const isImageMove =
      Boolean(draggedImage) ||
      event.dataTransfer.types.includes("application/x-index-image-block");

    if (isImageMove) {
      event.preventDefault();

      if (!editor || !draggedImage) return;

      const pointerTarget = document.elementFromPoint(
        event.clientX,
        event.clientY,
      );
      const targetBlock =
        pointerTarget instanceof HTMLElement
          ? getTopLevelEditorBlock(pointerTarget)
          : null;

      if (!targetBlock) {
        editor.appendChild(draggedImage);
      } else if (targetBlock !== draggedImage) {
        const bounds = targetBlock.getBoundingClientRect();
        const placeBefore = event.clientY < bounds.top + bounds.height / 2;

        editor.insertBefore(
          draggedImage,
          placeBefore ? targetBlock : targetBlock.nextSibling,
        );
      }

      draggedImageRef.current = null;
      syncValue();
      return;
    }

    placeCursorAtDropPoint(event.clientX, event.clientY);

    const file = Array.from(event.dataTransfer.files).find((item) =>
      item.type.startsWith("image/"),
    );

    if (event.dataTransfer.files.length > 0) {
      event.preventDefault();

      if (file) {
        void addDroppedImage(file);
      } else {
        setMessage("This file type cannot be dropped into the writing page.");
      }

      return;
    }

    const droppedText = event.dataTransfer.getData("text/plain").trim();

    if (looksLikeImageUrl(droppedText)) {
      event.preventDefault();
      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(droppedText) + '" alt="" />' +
          "<figcaption contenteditable=\"true\"></figcaption></figure>",
      );
    }
  }

  // Import Markdown, text, HTML, and common code files into the page.
  async function importFile(file?: File) {
    // Skip empty picks before trying to read a file.
    if (!file) return;

    // Stop oversized imports before they fill the writing page.
    if (file.size > MAX_BODY_LENGTH) {
      setMessage("This file is too large. Try a smaller file.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    const codeExtensions = [
      "js", "jsx", "mjs", "cjs", "ts", "tsx", "py", "css", "xml",
      "sql", "sh", "yaml", "yml", "java", "go", "rs", "php",
      "rb", "swift", "kt", "c", "cpp", "h", "cs", "vue", "svelte",
      "toml", "ini", "graphql",
    ];

    if (extension === "pdf" || extension === "docx") {
      setMessage(
        "For PDF or Word files, copy the content and paste it here. " +
          "The editor keeps the copied formatting.",
      );
      return;
    }

    try {
      const text = await file.text();
      let imported = text;

      if (extension === "csv" || extension === "tsv") {
        const separator = extension === "tsv" ? "\t" : ",";
        const rows = text.trim().split(/\r?\n/).map((row) =>
          row.split(separator).map((cell) => cell.trim().replace(/^"|"$/g, "")),
        );
        imported = rows.length
          ? [
              "| " + rows[0].join(" | ") + " |",
              "| " + rows[0].map(() => "---").join(" | ") + " |",
              ...rows.slice(1).map((row) => "| " + row.join(" | ") + " |"),
            ].join("\n")
          : "";
      } else if (extension === "html" || extension === "htm") {
        const parsed = new DOMParser().parseFromString(text, "text/html");
        imported = htmlToMarkdown(parsed.body.innerHTML);
      } else if (extension === "json") {
        try {
          imported = "```json\n" +
            JSON.stringify(JSON.parse(text), null, 2) +
            "\n```";
        } catch {
          imported = "```json\n" + text + "\n```";
        }
      } else if (codeExtensions.includes(extension)) {
        const language = ["js", "jsx", "mjs", "cjs"].includes(extension)
          ? "javascript"
          : ["ts", "tsx"].includes(extension)
            ? "typescript"
            : extension;
        imported = "```" + language + "\n" + text + "\n```";
      }

      // Keep imported content within the same limit as a typed resource.
      if (imported.length > MAX_BODY_LENGTH) {
        setMessage("This file is too large. Try a smaller file.");
        return;
      }

      insertHtmlAtCursor(markdownToEditorHtml(imported));
      setMessage(file.name + " added to the page.");
    } catch {
      setMessage("This file could not be opened as text.");
    }
  }

  // Download a Markdown copy without changing the saved resource.
  function exportMarkdown() {
    const blob = new Blob([value], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "index-resource.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  // Keep the insert menu small and close to the writing area.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "/" && !window.getSelection()?.toString()) {
      setShowInsertMenu(true);
    }
    if (event.key === "Escape") setShowInsertMenu(false);
  }

  return (
    <section
      data-inspector-name="INDEX-FEATURE-RESOURCE-BODY-EDITOR"
      data-component="ResourceBodyEditor"
      className="overflow-hidden rounded-2xl border border-color_3 bg-color_1"
    >
      {/* ================================================================== */}
      {/* SMALL WRITING TOOLBAR (Keep common actions close)                  */}
      {/* ================================================================== */}
      <div
        className={[
          "flex flex-wrap items-center gap-1 border-b border-color_3",
          "px-3 py-2",
        ].join(" ")}
      >
        <button
          type="button"
          title="Undo"
          aria-label="Undo"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("undo")}
          className="editor-tool"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          title="Redo"
          aria-label="Redo"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("redo")}
          className="editor-tool"
        >
          <Redo2 size={16} />
        </button>
        <span className="mx-1 h-5 border-l border-color_3" />
        <button
          type="button"
          title="Heading 1"
          aria-label="Heading 1"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("formatBlock", "h1")}
          className="editor-tool"
        >
          <Heading1 size={16} />
        </button>
        <button
          type="button"
          title="Heading 2"
          aria-label="Heading 2"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("formatBlock", "h2")}
          className="editor-tool"
        >
          <Heading2 size={16} />
        </button>
        <button
          type="button"
          title="Bold"
          aria-label="Bold"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("bold")}
          className="editor-tool"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          title="Italic"
          aria-label="Italic"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("italic")}
          className="editor-tool"
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          title="Bullet list"
          aria-label="Bullet list"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("insertUnorderedList")}
          className="editor-tool"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          title="Numbered list"
          aria-label="Numbered list"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("insertOrderedList")}
          className="editor-tool"
        >
          <ListOrdered size={16} />
        </button>
        <button
          type="button"
          title="Quote"
          aria-label="Quote"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("formatBlock", "blockquote")}
          className="editor-tool"
        >
          <Quote size={16} />
        </button>
        <button
          type="button"
          title="Code block"
          aria-label="Code block"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insertHtmlAtCursor("<pre><code></code></pre>")}
          className="editor-tool"
        >
          <Code2 size={16} />
        </button>
        <button
          type="button"
          title="Divider"
          aria-label="Divider"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insertHtmlAtCursor("<hr /><p><br /></p>")}
          className="editor-tool"
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          title="Add image"
          aria-label="Add image"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            rememberSelection();
            fileInputRef.current?.click();
          }}
          className="editor-tool"
        >
          <ImagePlus size={16} />
        </button>
        <button
          type="button"
          title="Import file"
          aria-label="Import file"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            rememberSelection();
            fileInputRef.current?.click();
          }}
          className="editor-tool"
        >
          <FileUp size={16} />
        </button>
        <button
          type="button"
          title="Export Markdown"
          aria-label="Export Markdown"
          onClick={exportMarkdown}
          className="editor-tool"
        >
          <Download size={16} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMPORT_TYPES}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file?.type.startsWith("image/")) {
              void addDroppedImage(file);
            } else {
              void importFile(file);
            }
            event.target.value = "";
          }}
        />
      </div>

      {/* ================================================================== */}
      {/* CONTINUOUS PAGE (Write and arrange content)                         */}
      {/* ================================================================== */}
      <div className="relative">
        {showInsertMenu && (
          <div
            className={[
              "absolute left-4 top-3 z-20 w-56 rounded-xl border",
              "border-color_3 bg-color_2 p-2 shadow-xl",
            ].join(" ")}
          >
            <p className="px-2 py-1 text-xs font-semibold text-color_5">
              INSERT BLOCK
            </p>
            {[
              { label: "Heading 1", html: "<h1></h1>" },
              { label: "Heading 2", html: "<h2></h2>" },
              { label: "Quote", html: "<blockquote><p></p></blockquote>" },
              { label: "Code block", html: "<pre><code></code></pre>" },
              { label: "Divider", html: "<hr /><p></p>" },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  editorRef.current?.focus();
                  document.execCommand("delete");
                  insertHtmlAtCursor(item.html);
                  setShowInsertMenu(false);
                }}
                className={[
                  "block w-full rounded-lg px-3 py-2 text-left text-sm",
                  "hover:bg-color_3",
                ].join(" ")}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <div
          ref={editorRef}
          onPointerDown={handleImageResizeStart}
          onPointerMove={handleImageResizeMove}
          onPointerUp={handleImageResizeEnd}
          onPointerCancel={handleImageResizeEnd}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="Write your resource"
          aria-multiline="true"
          spellCheck
          onInput={syncValue}
          onPaste={handlePaste}
          onDrop={handleDrop}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onMouseUp={() => {
            rememberSelection();
            syncValue();
          }}
          onTouchEnd={() => {
            rememberSelection();
            syncValue();
          }}
          onDragOver={(event) => {
            if (
              draggedImageRef.current ||
              event.dataTransfer.files.length ||
              event.dataTransfer.types.includes("Files") ||
              event.dataTransfer.types.includes("text/plain") ||
              event.dataTransfer.types.includes(
                "application/x-index-image-block",
              )
            ) {
              event.preventDefault();
            }
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={() => {
            rememberSelection();
            if (window.getSelection()?.toString()) setShowInsertMenu(false);
          }}
          onClick={() => {
            rememberSelection();
            setShowInsertMenu(false);
          }}
          className={[
            "index-writing-canvas min-h-[520px] px-5 py-7 text-base",
            "leading-8 text-color_4 outline-none sm:px-10 sm:py-10",
          ].join(" ")}
          data-placeholder={EDITOR_PLACEHOLDER}
        />
      </div>

      {/* ================================================================== */}
      {/* QUIET STATUS (Show feedback without interrupting writing)          */}
      {/* ================================================================== */}
      <div
        className={[
          "flex flex-wrap items-center justify-between gap-2 border-t",
          "border-color_3 px-4 py-2 text-xs text-color_5",
        ].join(" ")}
      >
        <span>{message || DEFAULT_EDITOR_MESSAGE}</span>
        <span>{value.length.toLocaleString()} characters</span>
      </div>

      <style jsx>{`
        .editor-tool {
          display: inline-flex;
          width: 34px;
          height: 34px;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          color: var(--color-color_5);
        }
        .editor-tool:hover {
          background: var(--color-color_3);
          color: var(--color-color_4);
        }
        .index-writing-canvas:empty::before {
          color: var(--color-color_5);
          content: attr(data-placeholder);
          pointer-events: none;
        }
        .index-writing-canvas :global(h1) {
          margin: 1.4rem 0 0.8rem;
          font-size: 2rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .index-writing-canvas :global(h2) {
          margin: 1.25rem 0 0.65rem;
          font-size: 1.5rem;
          font-weight: 650;
          line-height: 1.3;
        }
        .index-writing-canvas :global(h3) {
          margin: 1rem 0 0.5rem;
          font-size: 1.2rem;
          font-weight: 650;
        }
        .index-writing-canvas :global(p) {
          margin: 0.7rem 0;
          min-height: 1.5rem;
        }
        .index-writing-canvas :global(blockquote) {
          margin: 1rem 0;
          border-left: 3px solid var(--color-color_6);
          padding: 0.25rem 0 0.25rem 1rem;
          color: var(--color-color_5);
        }
        .index-writing-canvas :global(pre) {
          margin: 1rem 0;
          overflow: auto;
          border-radius: 0.8rem;
          background: var(--color-color_3);
          padding: 1rem;
          font-family: ui-monospace, monospace;
          font-size: 0.85rem;
          line-height: 1.7;
          white-space: pre;
        }
        .index-writing-canvas :global(code) {
          border-radius: 0.25rem;
          background: var(--color-color_3);
          padding: 0.1rem 0.25rem;
          font-family: ui-monospace, monospace;
          font-size: 0.9em;
        }
        .index-writing-canvas :global(pre code) {
          background: transparent;
          padding: 0;
        }
        .index-writing-canvas :global(ul),
        .index-writing-canvas :global(ol) {
          margin: 0.8rem 0;
          padding-left: 1.6rem;
        }
        .index-writing-canvas :global(ul) { list-style: disc; }
        .index-writing-canvas :global(ol) { list-style: decimal; }
        .index-writing-canvas :global(figure) {
          position: relative;
          display: block;
          min-width: 160px;
          max-width: 100%;
          margin: 1.25rem 0;
          overflow: hidden;
          resize: none;
          border-radius: 0.8rem;
          padding: 0.25rem;
          background: var(--color-color_2);
        }
        .index-writing-canvas :global(figure::after) {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 28px;
          height: 28px;
          border-right: 3px solid var(--color-color_6);
          border-bottom: 3px solid var(--color-color_6);
          border-bottom-right-radius: 0.8rem;
          content: "";
          cursor: nwse-resize;
          touch-action: none;
        }
        .index-writing-canvas :global(figure img) {
          display: block;
          width: 100%;
          max-width: 100%;
          border-radius: 0.55rem;
        }
        .index-writing-canvas :global(figcaption) {
          padding: 0.4rem 0.2rem;
          color: var(--color-color_5);
          font-size: 0.75rem;
          line-height: 1.4;
        }
        .index-writing-canvas :global(table) {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .index-writing-canvas :global(th),
        .index-writing-canvas :global(td) {
          border: 1px solid var(--color-color_3);
          padding: 0.5rem;
          text-align: left;
        }
        @media (max-width: 640px) {
          .index-writing-canvas { min-height: 420px; padding: 1.25rem; }
          .index-writing-canvas :global(figure::after) {
            width: 32px;
            height: 32px;
          }
        }
      `}</style>
    </section>
  );
}
