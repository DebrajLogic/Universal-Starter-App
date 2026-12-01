"use client";

// =============================================================================
// SECTION: IMPORTS (Load browser, React, and account tools)
// =============================================================================

import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { auth } from "@/AUTH";

// =============================================================================
// SECTION: SETTINGS AND TYPES (Name the saved switch and label positions)
// =============================================================================

const STORAGE_KEY = "mainapp_component_labels";
const CHANGE_EVENT = "mainapp-component-labels-change";

type LabelTarget = {
  id: string;
  top: number;
  left: number;
};

// =============================================================================
// SECTION: LABEL SETTINGS HOOK (Check access and save the label switch)
// =============================================================================

/**
 * Keep the label switch in sync with the signed-in Super Admin.
 */
export function useComponentLabels(
  isSuperAdminOverride?: boolean
) {
  // Store whether the current account can use component labels.
  const [isSuperAdmin, setIsSuperAdmin] = useState(
    isSuperAdminOverride === true
  );

  // Store whether component labels are currently visible.
  const [enabled, setEnabled] = useState(false);

  // Use the supplied role, or check the signed-in account.
  useEffect(() => {
    let active = true;

    // Use a role that the page has already checked on the server.
    if (isSuperAdminOverride !== undefined) {
      setIsSuperAdmin(isSuperAdminOverride);
      return () => {
        active = false;
      };
    }

    // Check the current account through the existing auth service.
    void auth
      .getCurrentUser()
      .then((user) => {
        if (!active) return;

        setIsSuperAdmin(
          !!user &&
          "role" in user &&
          user.role === "super_admin"
        );
      })
      .catch(() => {
        if (active) setIsSuperAdmin(false);
      });

    return () => {
      active = false;
    };
  }, [isSuperAdminOverride]);

  // Load and sync the saved switch after the role check passes.
  useEffect(() => {
    // Hide labels when this account is not a Super Admin.
    if (!isSuperAdmin) {
      setEnabled(false);
      return;
    }

    // Read the saved switch from this browser.
    const sync = () => {
      try {
        setEnabled(
          window.localStorage.getItem(STORAGE_KEY) === "true"
        );
      } catch {
        setEnabled(false);
      }
    };

    // Sync the switch when another browser tab changes it.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };

    sync();

    // Listen for changes in this tab and in other tabs.
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [isSuperAdmin]);

  // Save the new switch value and notify other parts of the page.
  const toggle = useCallback(() => {
    // Do not allow accounts without access to turn labels on.
    if (!isSuperAdmin) return;

    const next = !enabled;

    // Save the choice in this browser.
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        next ? "true" : "false"
      );
    } catch {
      return;
    }

    setEnabled(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [enabled, isSuperAdmin]);

  return { isSuperAdmin, enabled, toggle };
}

// =============================================================================
// SECTION: LABEL SWITCH (Let Super Admins show or hide component names)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-COMPONENT-LABEL-TOGGLE
 * Keep this label in sync with the component's purpose.
 */
export function ComponentLabelsToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="mt-2 border-t border-color_3 pt-2">
      <div
        className="
          flex items-center justify-between gap-2
          rounded-lg px-3 py-2
        "
      >
        <span
          className="
            min-w-0 text-xs font-semibold text-color_5
          "
        >
          Component labels
        </span>

        <button
          type="button"
          role="switch"
          aria-label="Show component labels"
          aria-checked={enabled}
          onClick={onToggle}
          className={
            "relative h-6 w-11 shrink-0 rounded-full " +
            "border transition-colors " +
            (
              enabled
                ? "border-emerald-600 bg-emerald-600"
                : "border-color_3 bg-color_3"
            )
          }
        >
          <span
            className={
              "absolute top-0.5 h-4 w-4 rounded-full " +
              "bg-white shadow transition-all " +
              (enabled ? "left-[23px]" : "left-0.5")
            }
          />
        </button>
      </div>

      <p className="px-3 pb-1 text-[10px] leading-4 text-color_5">
        {
          enabled
            ? "Labels are visible on this dashboard."
            : "Show the names of major dashboard areas."
        }
      </p>
    </div>
  );
}

// =============================================================================
// SECTION: LABEL OVERLAY (Place labels over dashboard components)
// =============================================================================

/**
 * COMPONENT: SA-SHARED-COMPONENT-LABEL-OVERLAY
 * Keep this label in sync with the component's purpose.
 */
export function ComponentLabelsOverlay({
  enabled,
}: {
  enabled: boolean;
}) {
  // Wait until the browser has mounted before using its page elements.
  const [mounted, setMounted] = useState(false);

  // Store the visible component names and their screen positions.
  const [targets, setTargets] = useState<LabelTarget[]>([]);

  // Mark the overlay ready after the page mounts in the browser.
  useEffect(() => setMounted(true), []);

  // Find and track components while the label switch is on.
  useEffect(() => {
    // Clear old labels when the switch is off.
    if (!enabled) {
      setTargets([]);
      return;
    }

    let frame = 0;

    // Read the visible component labels and their screen positions.
    const update = () => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const next: LabelTarget[] = [];

        document
          .querySelectorAll<HTMLElement>("[data-component-id]")
          .forEach((element) => {
            // Do not label elements inside the label overlay itself.
            if (
              element.closest("[data-component-labels-overlay]")
            ) {
              return;
            }

            const id = element.dataset.componentId?.trim();
            const rect = element.getBoundingClientRect();

            // Skip elements without a name or visible size.
            if (
              !id ||
              rect.width < 2 ||
              rect.height < 2
            ) {
              return;
            }

            // Skip elements hidden by the page styles.
            const style = window.getComputedStyle(element);

            if (
              style.display === "none" ||
              style.visibility === "hidden"
            ) {
              return;
            }

            next.push({
              id,
              top: Math.max(4, rect.top + 4),
              left: Math.max(4, rect.left + 4),
            });
          });

        setTargets(next);
      });
    };

    update();

    // Refresh positions when the page moves or changes size.
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);

    // Watch for dashboard parts being added, removed, or restyled.
    const observer = new MutationObserver(update);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-component-id",
        "class",
        "style",
      ],
    });

    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  // Show nothing until the overlay is ready and has labels to display.
  if (!enabled || !mounted || !targets.length) return null;

  return createPortal(
    <div
      data-component-labels-overlay="true"
      aria-hidden="true"
      className="
        pointer-events-none fixed inset-0 z-[9997]
      "
    >
      {targets.map((target, index) => (
        <span
          key={target.id + "-" + index}
          className="
            absolute inline-flex max-w-[min(80vw,360px)]
            -translate-y-1/2 truncate rounded-full
            border border-fuchsia-300/70 bg-fuchsia-700
            px-2.5 py-1 font-mono text-[10px]
            font-bold leading-none text-white shadow-md
          "
          style={{
            top: target.top,
            left: target.left,
          }}
        >
          {target.id}
        </span>
      ))}
    </div>,
    document.body
  );
}
