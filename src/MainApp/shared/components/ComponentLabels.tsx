"use client";

// ============================================================================
// COMPONENT LABELS
// Lets super admins show stable component IDs across every shared dashboard.
// The switch is saved in this browser and the overlay never changes page layout.
// ============================================================================
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { auth } from "@/AUTH";

const STORAGE_KEY = "mainapp_component_labels";
const CHANGE_EVENT = "mainapp-component-labels-change";

type LabelTarget = {
  id: string;
  top: number;
  left: number;
  width: number;
  height: number;
};

export function useComponentLabels(isSuperAdminOverride?: boolean) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(isSuperAdminOverride === true);
  const [enabled, setEnabled] = useState(false);

  // Use a supplied server-checked role when available. Other shared dashboards
  // check the signed-in account through the existing MainApp auth action.
  useEffect(() => {
    let active = true;
    if (isSuperAdminOverride !== undefined) {
      setIsSuperAdmin(isSuperAdminOverride);
      return () => { active = false; };
    }

    void auth.getCurrentUser().then((user) => {
      if (!active) return;
      setIsSuperAdmin(!!user && "role" in user && user.role === "super_admin");
    }).catch(() => {
      if (active) setIsSuperAdmin(false);
    });

    return () => { active = false; };
  }, [isSuperAdminOverride]);

  // Load and sync the saved switch only after the role check passes.
  useEffect(() => {
    if (!isSuperAdmin) {
      setEnabled(false);
      return;
    }

    const sync = () => {
      try {
        setEnabled(window.localStorage.getItem(STORAGE_KEY) === "true");
      } catch {
        setEnabled(false);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };

    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [isSuperAdmin]);

  const toggle = useCallback(() => {
    if (!isSuperAdmin) return;
    const next = !enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
    } catch {
      return;
    }
    setEnabled(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [enabled, isSuperAdmin]);

  return { isSuperAdmin, enabled, toggle };
}

export function ComponentLabelsToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="mt-2 border-t border-color_3 pt-2">
      <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
        <span className="min-w-0 text-xs font-semibold text-color_5">Component labels</span>
        <button
          type="button"
          role="switch"
          aria-label="Show component labels"
          aria-checked={enabled}
          onClick={onToggle}
          className={"relative h-6 w-11 shrink-0 rounded-full border transition-colors " + (enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}
        >
          <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all " + (enabled ? "left-[23px]" : "left-0.5")} />
        </button>
      </div>
      <p className="px-3 pb-1 text-[10px] leading-4 text-color_5">{enabled ? "Labels are visible on this dashboard." : "Show the names of major dashboard areas."}</p>
    </div>
  );
}

export function ComponentLabelsOverlay({ enabled }: { enabled: boolean }) {
  const [mounted, setMounted] = useState(false);
  const [targets, setTargets] = useState<LabelTarget[]>([]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!enabled) {
      setTargets([]);
      return;
    }

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next: LabelTarget[] = [];
        document.querySelectorAll<HTMLElement>("[data-component-id]").forEach((element) => {
          if (element.closest("[data-component-labels-overlay]")) return;
          const id = element.dataset.componentId?.trim();
          const rect = element.getBoundingClientRect();
          if (!id || rect.width < 2 || rect.height < 2) return;
          const style = window.getComputedStyle(element);
          if (style.display === "none" || style.visibility === "hidden") return;
          next.push({
            id,
            top: Math.max(4, rect.top + 4),
            left: Math.max(4, rect.left + 4),
            width: rect.width,
            height: rect.height,
          });
        });
        setTargets(next);
      });
    };

    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-component-id", "class", "style"] });

    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled || !mounted || !targets.length) return null;

  return createPortal(
    <div data-component-labels-overlay="true" aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9997]">
      {targets.map((target, index) => (
        <div
          key={target.id + "-" + index}
          className="absolute rounded-sm border border-dashed border-fuchsia-500/80 bg-fuchsia-500/[0.025]"
          style={{ top: target.top, left: target.left, width: target.width, height: target.height }}
        >
          <span className="absolute left-0 top-0 max-w-[min(80vw,360px)] -translate-y-full truncate rounded-t-md bg-fuchsia-700 px-2 py-1 font-mono text-[10px] font-bold leading-4 text-white shadow">
            {target.id}
          </span>
        </div>
      ))}
    </div>,
    document.body,
  );
}
