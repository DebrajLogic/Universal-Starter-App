// =============================================================================
// CODE BLOCK ENGINE (Store clean source and let CodeMirror handle editing)
// =============================================================================
import { escapeHtml } from "../../../../shared/utils/html";
import {
  getCodeLanguageLabel,
  normalizeCodeLanguage,
} from "../../../../shared/engines/highlighting/highlighting.engine";

// Put the languages writers reach for first; keep specialist formats below.
export const CODE_LANGUAGES = [
  "javascript", "typescript", "jsx", "tsx", "python", "html", "css", "json",
  "sql", "bash", "markdown", "yaml", "java", "csharp", "cpp", "c", "go",
  "php", "ruby", "rust", "swift", "kotlin", "xml", "graphql", "ini", "toml",
  "text",
];

export type BuildCodeBlockOptions = {
  autoFocus?: boolean;
};

let nextCodeBlockId = 0;

// Build a safe source container that CodeMirror can mount into without
// changing the Markdown text that gets saved with the resource.
export function buildCodeBlockHtml(
  code: string,
  language: string,
  options: BuildCodeBlockOptions = {},
): string {
  const normalized = normalizeCodeLanguage(language);
  const safeLanguage = /^[a-z0-9_+-]{1,30}$/i.test(normalized)
    ? normalized
    : "text";
  const blockId = "index-code-block-" + (++nextCodeBlockId);
  const autoFocus = options.autoFocus
    ? ' data-code-autofocus="true"'
    : "";

  const languageOptions = [...CODE_LANGUAGES];

  // Keep a saved language visible even when its parser is not in this picker.
  if (!languageOptions.includes(safeLanguage)) {
    languageOptions.push(safeLanguage);
  }

  const optionHtml = languageOptions.map((option) =>
    '<option value="' + escapeHtml(option) + '"' +
    (option === safeLanguage ? " selected" : "") + ">" +
    escapeHtml(getCodeLanguageLabel(option)) +
    "</option>",
  ).join("");

  return (
    '<pre data-inspector-name="INDEX-CONTENT-EDITOR-CODEMIRROR-BLOCK"' +
    ' data-component="CodeMirrorCodeBlock"' +
    ' data-language="' + escapeHtml(safeLanguage) + '"' +
    ' data-code-block-id="' + blockId + '"' +
    autoFocus +
    ' contenteditable="false">' +
    '<span class="index-code-toolbar" contenteditable="false">' +
    '<span>CODE</span>' +
    '<select data-code-language aria-label="Code language">' +
    optionHtml + "</select></span>" +
    '<div class="index-code-editor-mount" data-code-editor-mount></div>' +
    '<code data-code-source="true" class="language-' +
    escapeHtml(safeLanguage) + '" hidden>' +
    escapeHtml(code) +
    "</code></pre>"
  );
}
