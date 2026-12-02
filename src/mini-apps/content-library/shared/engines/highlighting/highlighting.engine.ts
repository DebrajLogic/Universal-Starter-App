// =============================================================================
// CODEMIRROR LANGUAGE ENGINE (Use real parsers instead of guessing token colors)
// =============================================================================
import { languages } from "@codemirror/language-data";
import type { Extension } from "@codemirror/state";

// Keep saved language names stable while accepting common file extensions.
const CODE_LANGUAGE_ALIASES: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  py: "python",
  sh: "bash",
  shell: "bash",
  yml: "yaml",
  rs: "rust",
  cs: "csharp",
  kt: "kotlin",
  html5: "html",
  "c#": "csharp",
  "c++": "cpp",
  gql: "graphql",
  plaintext: "text",
  "plain-text": "text",
  "plain text": "text",
};

// Show familiar names in the picker and article preview.
const CODE_LANGUAGE_LABELS: Record<string, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  jsx: "JSX",
  tsx: "TSX",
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

// Use one stable language ID for saving, editing, and reading code.
export function normalizeCodeLanguage(language: string): string {
  const normalized = language.trim().toLowerCase();

  return CODE_LANGUAGE_ALIASES[normalized] || normalized || "text";
}

// Keep labels readable without changing the language ID saved in Markdown.
export function getCodeLanguageLabel(language: string): string {
  const normalized = normalizeCodeLanguage(language);

  return CODE_LANGUAGE_LABELS[normalized] ||
    (normalized === "text" ? "Plain text" : language.trim());
}

// Load only the parser a code block needs, so other language grammars stay lazy.
export async function loadCodeLanguageExtensions(
  language: string,
): Promise<Extension[]> {
  const normalized = normalizeCodeLanguage(language);

  if (normalized === "text") return [];

  if (normalized === "graphql") {
    const { graphql } = await import("cm6-graphql");

    return graphql();
  }

  // JSX and TSX need their parser flags set, not a JavaScript guess.
  if (normalized === "jsx" || normalized === "tsx") {
    const { javascript } = await import("@codemirror/lang-javascript");

    return [javascript({
      jsx: true,
      typescript: normalized === "tsx",
    }).extension];
  }

  const description = languages.find((item) =>
    item.name.toLowerCase() === normalized ||
    (item.alias || []).some(
      (alias) => alias.toLowerCase() === normalized,
    ),
  );

  if (!description) return [];

  const support = await description.load();

  return [support.extension];
}
