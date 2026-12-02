// =============================================================================
// RESOURCE BODY EDITOR HELPERS (Keep text conversion and safety rules reusable)
// =============================================================================
export const TEXT_COLORS = [
  "#111827",
  "#DC2626",
  "#EA580C",
  "#CA8A04",
  "#16A34A",
  "#0891B2",
  "#2563EB",
  "#9333EA",
];

export const HIGHLIGHT_COLORS = [
  "#FEF08A",
  "#BBF7D0",
  "#BFDBFE",
  "#FBCFE8",
  "#FED7AA",
  "#E9D5FF",
  "#E5E7EB",
  "#FEE2E2",
  "#FFEDD5",
  "#CFFAFE",
];

export const COLOR_PALETTE_STORAGE_KEY = "index-editor-color-palette-v1";
export const MAX_BODY_LENGTH = 750000;
export const IMAGE_LIMIT_BYTES = 140000;
export const EDITOR_PLACEHOLDER =
  "Start writing… Paste text, code, links, or images. Type / for blocks.";
export const DEFAULT_EDITOR_MESSAGE =
  "Paste Markdown, code, links, or images. Drag images to move them.";
export const ACCEPTED_IMPORT_TYPES = [
  ".md", ".markdown", ".txt", ".html", ".htm", ".json", ".csv", ".tsv",
  ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mdx", ".py", ".css",
  ".sql", ".sh", ".yaml", ".yml", ".xml", ".java", ".go", ".rs", ".php",
  ".rb", ".swift", ".kt", ".c", ".cpp", ".h", ".cs", ".vue", ".svelte",
  ".toml", ".ini", ".graphql", "image/*",
].join(",");

// =============================================================================
// MARKDOWN HELPERS (Keep saved content portable and easy to reuse)
// =============================================================================

// Keep language choices easy to scan on desktop and mobile.
export const CODE_LANGUAGES = [
  "text", "javascript", "typescript", "python", "html", "css", "json",
  "sql", "bash", "yaml", "markdown", "java", "go", "rust", "c", "cpp",
  "csharp", "php", "ruby", "swift", "kotlin", "xml",
];

function normalizeCodeLanguage(language: string): string {
  const aliases: Record<string, string> = {
    js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
    ts: "typescript", tsx: "typescript", py: "python", sh: "bash",
    shell: "bash", yml: "yaml", rs: "rust", cs: "csharp",
  };
  const normalized = language.trim().toLowerCase();
  return aliases[normalized] || normalized || "text";
}

// Guess common languages from their syntax; uncertain samples stay plain text.
export function detectCodeLanguage(code: string): string {
  const source = code.trim();
  if (!source) return "text";

  if (/^(?:\{|\[)/.test(source)) {
    try {
      JSON.parse(source);
      return "json";
    } catch {
      // A failed JSON parse lets the other language checks continue.
    }
  }
  const languageRules: Array<[string, RegExp]> = [
    [
      "html",
      new RegExp([
        "^<!doctype\\s+html",
        "^<html[\\s>]",
        "<\\/?(div|main|section|article|body|head|script|style)\\b",
      ].join("|"), "i"),
    ],
    [
      "sql",
      /^\s*(SELECT|WITH|INSERT|UPDATE|DELETE|CREATE TABLE|ALTER TABLE)\b/im,
    ],
    [
      "bash",
      /^#!.*(bash|sh)|^\s*(echo|cd|npm|pnpm|yarn|git|docker|mkdir|curl)\s+/m,
    ],
    [
      "python",
      /^\s*(def |class |from \w+ import |import \w+|print\()/m,
    ],
    [
      "typescript",
      /^\s*(interface |type \w+\s*=|enum )|:\s*(string|number|boolean|unknown|any)\b/m,
    ],
    [
      "java",
      /^\s*(public class |private class |class \w+\s*\{)|\bSystem\.out\./m,
    ],
    ["go", /^\s*(package main|func \w+\()/m],
    ["rust", /^\s*(fn main|use std::|let mut )/m],
    ["cpp", /^\s*(#include|int main\s*\()/m],
    [
      "javascript",
      new RegExp([
        "^\\s*(const |let |var |function |export |import )",
        "=>|console\\.(log|warn|error)\\(",
      ].join("|"), "m"),
    ],
    ["css", /^[.#]?[\w-]+\s*\{[^}]*:[^}]*;?\s*\}/s],
    ["yaml", /^\s*[\w-]+:\s*[^\n]+(?:\n[\w-]+:\s*[^\n]+)+/],
  ];

  for (const [language, pattern] of languageRules) {
    if (pattern.test(source)) {
      if (language !== "python" ||
          /:|\breturn\b|\bself\b/.test(source)) return language;
    }
  }

  return "text";
}

// Color each language with its own keywords, built-ins and token rules.
export function highlightCodeHtml(code: string, language: string): string {
  const normalized = normalizeCodeLanguage(language);

  const languageKeywords: Record<string, string> = {
    javascript: [
      "const let var function return if else for while do switch case break",
      "continue try catch finally throw new class extends implements interface",
      "type enum import export from as async await default this super yield",
      "delete typeof instanceof in of true false null undefined",
    ].join(" "),
    typescript: [
      "const let var function return if else for while do switch case break",
      "continue try catch finally throw new class extends implements interface",
      "type enum import export from as async await default this super yield",
      "delete typeof instanceof in of keyof infer declare abstract satisfies",
      "true false null undefined",
    ].join(" "),
    python: [
      "def class return if elif else for while break continue try except",
      "finally raise with as import from async await lambda yield pass self",
      "True False None and or not in is global nonlocal assert del",
    ].join(" "),
    sql: [
      "SELECT FROM WHERE JOIN LEFT RIGHT OUTER INNER FULL CROSS ON AS INSERT",
      "INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP ORDER BY GROUP",
      "BY HAVING LIMIT DISTINCT PRIMARY KEY FOREIGN REFERENCES NOT NULL UNIQUE",
      "DEFAULT CHECK INDEX VIEW UNION ALL CASE WHEN THEN ELSE END IS IN",
      "EXISTS LIKE BETWEEN",
    ].join(" "),
    bash: [
      "if then else elif fi for while do done case esac function select in",
      "export local readonly declare source return exit break continue",
    ].join(" "),
    json: [
      "true false null",
    ].join(" "),
    html: [
      "doctype html head body title meta link style script main section",
      "article div span header footer nav form input button img picture",
      "source video audio table thead tbody tr td th ul ol li p h1 h2 h3 a",
    ].join(" "),
    xml: [
      "xml version encoding",
    ].join(" "),
    css: [
      "important media supports keyframes from to",
    ].join(" "),
    yaml: [
      "true false null yes no on off",
    ].join(" "),
    java: [
      "abstract assert boolean break byte case catch char class const",
      "continue default do double else enum extends final finally float for",
      "if implements import instanceof int interface long native new package",
      "private protected public return short static strictfp super switch",
      "synchronized this throw throws transient try void volatile while",
    ].join(" "),
    go: [
      "break case chan const continue default defer else fallthrough for func",
      "go goto if import interface map package range return select struct",
      "switch type var",
    ].join(" "),
    rust: [
      "as async await break const continue crate dyn else enum extern false",
      "fn for if impl in let loop match mod move mut pub ref return self Self",
      "static struct super trait true type unsafe use where while",
    ].join(" "),
    c: [
      "auto break case char const continue default do double else enum extern",
      "float for goto if inline int long register restrict return short",
      "signed sizeof static struct switch typedef union unsigned void",
      "volatile while",
    ].join(" "),
    cpp: [
      "alignas alignof and asm auto bool break case catch char class const",
      "constexpr continue decltype default delete do double else enum",
      "explicit export extern false float for friend goto if inline int long",
      "mutable namespace new noexcept not nullptr operator private protected",
      "public register return short signed sizeof static static_assert struct",
      "switch template this thread_local throw true try typedef typeid",
      "typename union unsigned using virtual void volatile wchar_t while",
    ].join(" "),
    csharp: [
      "abstract as base bool break byte case catch char checked class const",
      "continue decimal default delegate do double else enum event explicit",
      "extern false finally fixed float for foreach goto if implicit in int",
      "interface internal is lock long namespace new null object operator out",
      "override params private protected public readonly ref return sbyte",
      "sealed short sizeof stackalloc static string struct switch this throw",
      "true try typeof uint ulong unchecked unsafe ushort using virtual void",
      "volatile while",
    ].join(" "),
    php: [
      "abstract and array as break callable case catch class clone const",
      "continue declare default do echo else elseif empty enddeclare endfor",
      "endforeach endif endswitch endwhile eval exit extends final finally fn",
      "for foreach function global if implements include include_once",
      "instanceof insteadof interface isset list namespace new or print",
      "private protected public require require_once return static switch",
      "throw trait try unset use var while xor yield",
    ].join(" "),
    ruby: [
      "alias and begin break case class def defined do else elsif end ensure",
      "false for if in module next nil not or redo rescue retry return self",
      "super then true undef unless until when while yield",
    ].join(" "),
    swift: [
      "associatedtype class deinit enum extension fileprivate func import",
      "init inout internal let open operator private protocol public rethrows",
      "static struct subscript typealias var break case continue default",
      "defer do else fallthrough for guard if repeat return switch where",
      "while as Any catch false is nil super self Self throw throws true try",
    ].join(" "),
    kotlin: [
      "as break class continue do else false for fun if in interface is null",
      "object package return super this throw true try typealias typeof val",
      "var when while",
    ].join(" "),
    yaml: [
      "true false null yes no on off",
    ].join(" "),
    markdown: [
      "true false",
    ].join(" "),
  };

  const languageBuiltins: Record<string, string> = {
    javascript: [
      "console window document Math JSON Array Object String Number Boolean",
      "Promise Date Error Map Set RegExp Intl Symbol BigInt parseInt",
      "parseFloat isNaN fetch setTimeout setInterval",
    ].join(" "),
    typescript: [
      "console window document Math JSON Array Object String Number Boolean",
      "Promise Date Error Map Set RegExp Intl Symbol BigInt Partial Required",
      "Pick Omit Record Readonly Promise",
    ].join(" "),
    python: [
      "print len range enumerate zip map filter sum min max abs round sorted",
      "reversed str int float bool list dict tuple set frozenset open input",
      "isinstance issubclass super property staticmethod classmethod",
    ].join(" "),
    sql: [
      "COUNT SUM AVG MIN MAX COALESCE CAST CONVERT NOW CURRENT_DATE",
      "CURRENT_TIMESTAMP LOWER UPPER TRIM CONCAT SUBSTRING",
    ].join(" "),
    bash: [
      "echo printf pwd cd ls cat grep find sed awk curl wget git npm node",
      "mkdir rm cp mv chmod",
    ].join(" "),
    java: [
      "System String Integer Boolean Long Double Float Math Objects List Map",
      "Set ArrayList HashMap Optional",
    ].join(" "),
    go: [
      "append cap close complex copy delete imag len make new panic print",
      "println real recover",
    ].join(" "),
    rust: [
      "Some None Ok Err Vec String Option Result Box Rc Arc println format",
      "vec",
    ].join(" "),
    c: [
      "printf scanf malloc calloc realloc free strlen strcpy strcmp",
    ].join(" "),
    cpp: [
      "cout cin cerr endl string vector map unordered_map unique_ptr",
      "shared_ptr make_unique make_shared",
    ].join(" "),
    csharp: [
      "Console String Int32 Boolean List Dictionary Task DateTime",
    ].join(" "),
    php: [
      "echo print count array_map array_filter json_encode json_decode isset",
      "empty",
    ].join(" "),
    ruby: [
      "puts print p gets attr_reader attr_writer attr_accessor",
    ].join(" "),
    swift: [
      "print dump fatalError assert precondition",
    ].join(" "),
    kotlin: [
      "println print listOf mutableListOf mapOf setOf",
    ].join(" "),
  };

  const languageTypes: Record<string, string> = {
    typescript: [
      "string number boolean any unknown never void object undefined null",
    ].join(" "),
    javascript: [
      "Array Object String Number Boolean Function Promise Date Map Set",
    ].join(" "),
    python: [
      "str int float bool list dict tuple set bytes",
    ].join(" "),
    java: [
      "String Integer Boolean Long Double Float Character Object",
    ].join(" "),
    go: [
      "string int int8 int16 int32 int64 uint byte rune bool float32 float64",
      "error",
    ].join(" "),
    rust: [
      "bool char str String i8 i16 i32 i64 u8 u16 u32 u64 usize f32 f64",
    ].join(" "),
    c: [
      "char int float double void size_t",
    ].join(" "),
    cpp: [
      "bool char int float double void string vector",
    ].join(" "),
    csharp: [
      "bool byte char decimal double float int long object sbyte short string",
      "uint ulong ushort",
    ].join(" "),
    php: [
      "string int float bool array object callable iterable void mixed",
    ].join(" "),
    swift: [
      "String Int Double Float Bool Character Array Dictionary Set",
    ].join(" "),
    kotlin: [
      "Any Unit Nothing String Int Long Float Double Boolean List Map Set",
    ].join(" "),
  };

  const keywords = new Set((languageKeywords[normalized] || "").split(/\s+/));
  const builtins = new Set((languageBuiltins[normalized] || "").split(/\s+/));
  const types = new Set((languageTypes[normalized] || "").split(/\s+/));

  const commentPatterns: Record<string, string[]> = {
    javascript: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    typescript: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    java: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    go: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    rust: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    c: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    cpp: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    csharp: ["\\/\\*[\\s\\S]*?\\*\\/", "\\/\\/[^\\n]*"],
    css: ["\\/\\*[\\s\\S]*?\\*\\/"],
    sql: ["--[^\\n]*", "\\/\\*[\\s\\S]*?\\*\\/"],
    python: ["#[^\\n]*"],
    ruby: ["#[^\\n]*"],
    bash: ["#[^\\n]*"],
    yaml: ["#[^\\n]*"],
    php: ["#(?:[^\\n]*)", "\\/\\/[^\\n]*", "\\/\\*[\\s\\S]*?\\*\\/"],
  };

  const comments = commentPatterns[normalized] || [];
  const patterns = [
    ...comments,
    "<\\/?[A-Za-z][^>]*>",
    "\"(?:\\\\.|[^\"\\\\])*\"",
    "'(?:\\\\.|[^'\\\\])*'",
    "\\x60(?:\\\\.|[^\\x60\\\\])*\\x60",
    "\\b\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?\\b",
    "@[A-Za-z_$][\\w$]*",
    "[A-Za-z_$][\\w$]*",
    "===?|!==?|=>|<=|>=|&&|\\|\\||\\?\\?|\\?\\.",
    "[{}()[\\].,;:+*/%<>=!?&|~-]",
  ];

  const tokenPattern = new RegExp(patterns.join("|"), "gi");

  return code.replace(tokenPattern, (token, offset: number, source: string) => {
    let tokenType = "operator";

    if (comments.some((pattern) => new RegExp("^(?:" + pattern + ")$", "i").test(token))) {
      tokenType = "comment";
    } else if (/^["'\x60]/.test(token)) {
      tokenType = "string";
    } else if (/^<\/?[A-Za-z]/.test(token)) {
      tokenType = "tag";
    } else if (/^\d/.test(token)) {
      tokenType = "number";
    } else if (/^@[A-Za-z_$]/.test(token)) {
      tokenType = "builtin";
    } else if (/^[A-Za-z_$]/.test(token)) {
      const before = source.slice(0, offset).trimEnd();
      const after = source.slice(offset + token.length).trimStart();
      if (keywords.has(token)) {
        tokenType = "keyword";
      } else if (types.has(token)) {
        tokenType = "type";
      } else if (builtins.has(token)) {
        tokenType = "builtin";
      } else if (after.startsWith("(")) {
        tokenType = "function";
      } else if (before.endsWith(".")) {
        tokenType = "property";
      } else if (normalized === "json") {
        tokenType = "property";
      }
    }

    return '<span class="code-token-' + tokenType + '">' +
      escapeHtml(token) + "</span>";
  });
}

// Add a language picker above each code sample, without changing its text.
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

  return (
    '<pre data-language="' + escapeHtml(safeLanguage) + '">' +
    '<span class="index-code-toolbar" contenteditable="false">' +
    '<span>CODE</span>' +
    '<select data-code-language aria-label="Code language">' +
    optionHtml + "</select></span>" +
    '<code class="language-' + escapeHtml(safeLanguage) + '">' +
    (formattedHtml === undefined
      ? highlightCodeHtml(code, safeLanguage)
      : formattedHtml) +
    "</code></pre>"
  );
}

// Escape pasted text before it becomes part of the editable page.
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Choose black or white text based on the highlight's strongest contrast.
export function getReadableTextColor(background: string): string {
  const match = background.match(/^#([0-9a-f]{6})$/i);
  if (!match) return "#111827";

  const channels = [0, 2, 4].map((index) =>
    Number.parseInt(match[1].slice(index, index + 2), 16) / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const luminance =
    0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];

  const whiteContrast = 1.05 / (luminance + 0.05);
  const blackContrast = (luminance + 0.05) / 0.05;

  return blackContrast >= whiteContrast ? "#111827" : "#FFFFFF";
}

// Save browser color values as stable hex codes inside the resource Markdown.
export function normalizeEditorColor(value: string): string {
  const hex = value.match(/^#[0-9a-f]{6}$/i);

  if (hex) return hex[0].toUpperCase();

  const rgb = value.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i,
  );

  if (!rgb) return "";

  return (
    "#" +
    rgb.slice(1, 4).map((part) =>
      Math.min(255, Number(part)).toString(16).padStart(2, "0"),
    ).join("")
  ).toUpperCase();
}

// Convert common Markdown marks into HTML the writing page can edit.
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

// Turn Markdown into editable blocks when a writer pastes or imports it.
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

// Turn edited HTML back into Markdown so older resources stay compatible.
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

// Recognize Markdown so pasted content becomes real headings and lists.
export function looksLikeMarkdown(value: string): boolean {
  const hasMarkdownBlock =
    /(^#{1,3}\s|^>\s|^[-*+]\s|^\d+\.\s|\x60{3}|^---$|!\[)/m.test(value);
  const hasTableRow = /^\s*\|.+\|\s*$/m.test(value);

  return hasMarkdownBlock || hasTableRow;
}

// Recognize direct image links, including common Google image hosts.
export function looksLikeImageUrl(value: string): boolean {
  return (
    /^https?:\/\//i.test(value) &&
    (
      /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(value) ||
      /\.(googleusercontent|gstatic)\.com\//i.test(value)
    )
  );
}

// Accept safe web images and compressed images saved inside a resource.
export function isSafeImageSource(value: string): boolean {
  const isWebImage = /^https?:\/\//i.test(value);
  const isSmallEmbeddedImage =
    value.length <= IMAGE_LIMIT_BYTES * 2 &&
    /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value);

  return isWebImage || isSmallEmbeddedImage;
}

// Keep copied formatting while stripping scripts and unsafe pasted attributes.
export function sanitizePastedHtml(value: string): string {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const allowedTags = new Set([
    "a", "b", "blockquote", "br", "code", "div", "em", "figcaption",
    "figure", "h1", "h2", "h3", "hr", "i", "img", "li", "ol", "p",
    "pre", "strong", "table", "tbody", "td", "th", "thead", "tr",
    "span", "u", "ul",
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

    // Ignore copied toolbar labels so they never become part of the source.
    if (tag === "pre") {
      const code = node.querySelector("code");
      const language = node.getAttribute("data-language") ||
        code?.className.match(/language-([a-z0-9_+-]+)/i)?.[1] || "";
      if (/^[a-z0-9_+-]{1,30}$/i.test(language)) {
        clean.setAttribute("data-language", language);
      }
      const cleanCode = parsed.createElement("code");
      const sourceCode = code || node;

      // Keep safe bold, italic and color marks inside a formatted code sample.
      Array.from(sourceCode.childNodes).forEach((child) => {
        cleanNode(child).forEach((safeChild) => {
          cleanCode.appendChild(safeChild);
        });
      });
      clean.appendChild(cleanCode);
      return [clean];
    }

    if (tag === "a") {
      const href = node.getAttribute("href") || "";

      if (/^https?:\/\//i.test(href)) clean.setAttribute("href", href);
    }

    if (tag === "span") {
      const color = normalizeEditorColor(node.style.color);
      const highlight = normalizeEditorColor(node.style.backgroundColor);

      if (color) clean.style.color = color;
      if (highlight) clean.style.backgroundColor = highlight;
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
export function looksLikeCode(value: string): boolean {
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
export async function prepareImage(file: File): Promise<string> {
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
