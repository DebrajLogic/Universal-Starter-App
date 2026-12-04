"use client";

// SA-GATHER-PORTAL-THEME
// Keep menus and dialogs on the same theme as the Gather workspace.
import { useEffect, useState } from "react";

export function useGatherTheme(): "dark" | "light" {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const root = window.document.querySelector<HTMLElement>(
      ".resource-hub-theme[data-theme]",
    );
    if (!root) return;

    function syncTheme() {
      setTheme(root?.dataset.theme === "light" ? "light" : "dark");
    }

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return theme;
}
