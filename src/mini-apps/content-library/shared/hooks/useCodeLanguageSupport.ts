"use client";

// =============================================================================
// CODE LANGUAGE HOOK (Load one parser and clean up stale language requests)
// =============================================================================
import { useEffect, useState } from "react";
import type { Extension } from "@codemirror/state";
import { loadCodeLanguageExtension } from "../engines/highlighting/highlighting.engine";

// Load only the parser this code block needs and ignore late responses.
export function useCodeLanguageSupport(language: string): Extension[] {
  const [extensions, setExtensions] = useState<Extension[]>([]);

  useEffect(() => {
    let isActive = true;

    setExtensions([]);

    loadCodeLanguageExtension(language)
      .then((extension) => {
        if (isActive) setExtensions(extension ? [extension] : []);
      })
      .catch(() => {
        if (isActive) setExtensions([]);
      });

    return () => {
      isActive = false;
    };
  }, [language]);

  return extensions;
}
