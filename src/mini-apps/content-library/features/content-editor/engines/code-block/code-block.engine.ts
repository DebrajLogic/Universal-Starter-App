// =============================================================================
// CODE BLOCK ENGINE (Create and repaint code blocks in one predictable way)
// =============================================================================
import { escapeHtml } from "../../../../shared/utils/html";
import {
  detectCodeLanguage,
  highlightCodeHtml,
  normalizeCodeLanguage,
} from "../../../../shared/engines/highlighting/highlighting.engine";

// Put the languages writers reach for first; keep specialist formats below.
export const CODE_LANGUAGES = [
  "javascript", "typescript", "python", "html", "css", "json", "sql",
  "bash", "markdown", "yaml", "java", "csharp", "cpp", "c", "go",
  "php", "ruby", "rust", "swift", "kotlin", "xml", "graphql", "ini",
  "toml", "text",
];

// Show familiar names in the picker while keeping stable grammar IDs in HTML.
const CODE_LANGUAGE_LABELS: Record<string, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  html: "HTML",
  css: "CSS",
  json: "JSON",
  sql: "SQL",
  bash: "Bash",
  markdown: "Markdown",
  yaml: "YAML",
  java: "Java",
  csharp: "C#",
  cpp: "C++",
  c: "C",
  go: "Go",
  php: "PHP",
  ruby: "Ruby",
  rust: "Rust",
  swift: "Swift",
  kotlin: "Kotlin",
  xml: "XML",
  graphql: "GraphQL",
  ini: "INI",
  toml: "TOML",
  text: "Plain text",
};

export const MAX_CODE_BLOCK_HIGHLIGHT_LENGTH = 12000;

export type RefreshCodeBlockOptions = {
  autoDetect?: boolean;
};

// Build the full code block, including its language picker and safe code text.
export function buildCodeBlockHtml(
  code: string,
  language: string,
): string {
  const normalized = normalizeCodeLanguage(language);
  const safeLanguage = /^[a-z0-9_+-]{1,30}$/i.test(normalized)
    ? normalized
    : "text";
  const options = [...CODE_LANGUAGES];

  if (!options.includes(safeLanguage)) options.push(safeLanguage);

  const optionHtml = options.map((option) =>
    '<option value="' + escapeHtml(option) + '"' +
    (option === safeLanguage ? " selected" : "") + ">" +
    escapeHtml(CODE_LANGUAGE_LABELS[option] || option) +
    "</option>",
  ).join("");

  // Large samples stay plain so highlighting never blocks the writing flow.
  const codeHtml = code.length <= MAX_CODE_BLOCK_HIGHLIGHT_LENGTH
    ? highlightCodeHtml(code, safeLanguage)
    : escapeHtml(code);

  return (
    '<pre data-language="' + escapeHtml(safeLanguage) + '">' +
    '<span class="index-code-toolbar" contenteditable="false">' +
    '<span>CODE</span>' +
    '<select data-code-language aria-label="Code language">' +
    optionHtml + "</select></span>" +
    '<code class="hljs language-' + escapeHtml(safeLanguage) + '">' +
    codeHtml +
    "</code></pre>"
  );
}

// Keep language detection, picker state, and token markup in sync after edits.
export function refreshCodeBlock(
  block: HTMLPreElement,
  options: RefreshCodeBlockOptions = {},
): boolean {
  const code = block.querySelector("code");
  if (!code) return false;

  // Code blocks use language colors; old rich-text spans must not block them.
  const source = code.textContent || "";
  let language = normalizeCodeLanguage(
    block.dataset.language ||
      code.className.match(/language-([a-z0-9_+-]+)/i)?.[1] ||
      "text",
  );

  // Skip expensive detection for long samples so typing stays quick.
  if (source.length > MAX_CODE_BLOCK_HIGHLIGHT_LENGTH) {
    code.className = "hljs language-" + language;
    // Remove stale token spans once, then leave long source fast to edit.
    if (code.querySelector('[class^="hljs-"]')) {
      code.textContent = source;
    }
    return false;
  }

  if (options.autoDetect && language === "text") {
    const detected = detectCodeLanguage(source);
    if (detected !== "text") language = detected;
  }

  block.dataset.language = language;
  const picker = block.querySelector<HTMLSelectElement>(
    "select[data-code-language]",
  );
  if (picker) picker.value = language;

  code.className = "hljs language-" + language;
  code.innerHTML = highlightCodeHtml(source, language);
  return true;
}
