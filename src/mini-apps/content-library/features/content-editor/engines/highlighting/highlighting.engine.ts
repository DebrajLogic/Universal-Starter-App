// =============================================================================
// HIGHLIGHTING ENGINE (Give every code sample the same language-aware colors)
// =============================================================================
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import graphql from "highlight.js/lib/languages/graphql";
import html from "highlight.js/lib/languages/xml";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import yaml from "highlight.js/lib/languages/yaml";
import { escapeHtml } from "../../resource-body-editor.utils";

// Register each grammar once so every editor action uses the same highlighter.
const CODE_HIGHLIGHT_LANGUAGES = {
  bash, c, cpp, csharp, css, go, graphql, html, ini, java, javascript, json,
  kotlin, markdown, php, python, ruby, rust, sql, swift, typescript, yaml,
};

Object.entries(CODE_HIGHLIGHT_LANGUAGES).forEach(([name, grammar]) => {
  if (!hljs.getLanguage(name)) hljs.registerLanguage(name, grammar);
});
hljs.registerLanguage("xml", html);
if (!hljs.getLanguage("toml")) hljs.registerLanguage("toml", ini);

// Translate common file labels into the grammar Highlight.js understands.
const CODE_LANGUAGE_ALIASES: Record<string, string> = {
  js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", tsx: "typescript", py: "python", sh: "bash",
  shell: "bash", yml: "yaml", rs: "rust", cs: "csharp", kt: "kotlin",
  html5: "html",
};

// Keep one language name across imports, manual picks, and saved code blocks.
export function normalizeCodeLanguage(language: string): string {
  const normalized = language.trim().toLowerCase();
  return CODE_LANGUAGE_ALIASES[normalized] || normalized || "text";
}

// Detect a likely language only when the grammar has enough evidence.
export function detectCodeLanguage(code: string): string {
  const source = code.trim();
  if (!source) return "text";

  if (source.startsWith("{") || source.startsWith("[")) {
    try {
      JSON.parse(source);
      return "json";
    } catch {
      // Let the grammar detector check code that only starts like JSON.
    }
  }

  const detected = hljs.highlightAuto(source);
  return detected.language && detected.relevance >= 5
    ? normalizeCodeLanguage(detected.language)
    : "text";
}

// Return safe token markup. Unknown languages stay readable and uncolored.
export function highlightCodeHtml(code: string, language: string): string {
  const normalized = normalizeCodeLanguage(language);
  if (!code) return "";
  if (normalized === "text") return escapeHtml(code);

  if (hljs.getLanguage(normalized)) {
    return hljs.highlight(code, {
      language: normalized,
      ignoreIllegals: true,
    }).value;
  }

  return escapeHtml(code);
}
