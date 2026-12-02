// =============================================================================
// CODE BLOCK ENGINE (Create and repaint code blocks in one predictable way)
// =============================================================================
import { escapeHtml } from "../../../../shared/utils/html";
import {
  detectCodeLanguage,
  highlightCodeHtml,
  normalizeCodeLanguage,
} from "../../../../shared/engines/highlighting/highlighting.engine";

export const CODE_LANGUAGES = [
  "text", "javascript", "typescript", "python", "html", "css", "json",
  "sql", "bash", "yaml", "markdown", "java", "go", "rust", "c", "cpp",
  "csharp", "php", "ruby", "swift", "kotlin", "xml", "ini", "toml",
  "graphql",
];

export const MAX_CODE_BLOCK_HIGHLIGHT_LENGTH = 12000;

export type RefreshCodeBlockOptions = {
  autoDetect?: boolean;
};

// Build the full code block, including its language picker and safe code text.
export function buildCodeBlockHtml(
  code: string,
  language: string,
  formattedHtml?: string,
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
    escapeHtml(option === "text" ? "Plain text" : option) +
    "</option>",
  ).join("");

  const codeHtml = formattedHtml === undefined
    ? highlightCodeHtml(code, safeLanguage)
    : formattedHtml;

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

  // Keep hand-formatted code intact instead of painting over the writer's styles.
  if (code.querySelector("strong, b, em, i, u, a, span[style]")) return false;

  const source = code.textContent || "";
  let language = normalizeCodeLanguage(
    block.dataset.language ||
      code.className.match(/language-([a-z0-9_+-]+)/i)?.[1] ||
      "text",
  );

  // Skip expensive detection for long samples so typing stays quick.
  if (source.length > MAX_CODE_BLOCK_HIGHLIGHT_LENGTH) {
    code.className = "hljs language-" + language;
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
