"use client";

import { useEffect, useRef, useState } from "react";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

type InspectorTarget = {
  element: HTMLElement;
  name: string;
  source?: string;
  rect: { top: number; left: number; width: number; height: number };
};

type FiberLike = {
  type?: unknown;
  elementType?: unknown;
  stateNode?: unknown;
  return?: FiberLike | null;
  _debugSource?: { fileName?: string; lineNumber?: number } | null;
};

function componentName(type: unknown): string | null {
  if (typeof type === "function") {
    const value = type as { displayName?: string; name?: string };
    const name = value.displayName || value.name;
    return typeof name === "string" && name && name !== "Anonymous" ? name : null;
  }
  if (type && typeof type === "object") {
    const value = type as { displayName?: string; render?: { displayName?: string; name?: string }; type?: unknown };
    const name = value.displayName || value.render?.displayName || value.render?.name;
    if (name) return name;
    if (value.type && value.type !== type) return componentName(value.type);
  }
  return null;
}

function sourcePath(value?: string | null): string | undefined {
  if (!value) return undefined;
  const marker = value.lastIndexOf("/src/");
  return marker >= 0 ? value.slice(marker + 1) : value.replace(/^webpack:\/\//, "");
}

function findFiber(element: HTMLElement): { name: string; source?: string } | null {
  let current: HTMLElement | null = element;
  while (current) {
    const key = Object.keys(current).find((item) =>
      item.startsWith("__reactFiber$") || item.startsWith("__reactInternalInstance$")
    );
    if (key) {
      let fiber = (current as unknown as Record<string, FiberLike>)[key];
      let depth = 0;
      while (fiber && depth < 80) {
        const name = componentName(fiber.elementType) || componentName(fiber.type);
        if (name) {
          const fileName = fiber._debugSource?.fileName;
          return { name, source: sourcePath(fileName) };
        }
        fiber = fiber.return || null;
        depth += 1;
      }
    }
    current = current.parentElement;
  }
  return null;
}

function resolveTarget(node: EventTarget | null): InspectorTarget | null {
  let hovered: Element | null = node instanceof Element ? node : null;
  while (hovered && !(hovered instanceof HTMLElement)) hovered = hovered.parentElement;
  if (!(hovered instanceof HTMLElement)) return null;

  const explicit = hovered.closest<HTMLElement>("[data-component]");
  const host = explicit || hovered;
  if (host.closest("[data-inspector-overlay]")) return null;

  const explicitName = explicit?.dataset.component;
  const detected = explicitName ? null : findFiber(hovered);
  const name = explicitName || detected?.name;
  if (!name) return null;

  const source = explicit?.dataset.source || detected?.source;
  const rect = host.getBoundingClientRect();
  return {
    element: host,
    name,
    source,
    rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
  };
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const input = document.createElement("textarea");
    input.value = value;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    return copied;
  }
}

/**
 * Global visual component inspector.
 * It is mounted only for super_admin users while the persisted master switch is ON.
 */
export function ComponentInspector({ enabled }: { enabled: boolean }) {
  const [target, setTarget] = useState<InspectorTarget | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      setTarget(null);
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (frame.current !== null) return;
      const pointerTarget = event.target;
      frame.current = window.requestAnimationFrame(() => {
        frame.current = null;
        const next = resolveTarget(pointerTarget);
        setTarget(next);
      });
    };

    const handlePointerLeave = () => {
      setTarget(null);
    };

    const handleKeyCopy = async (event: MouseEvent) => {
      if (!event.altKey || event.button !== 0) return;
      const selected = resolveTarget(event.target);
      if (!selected) return;
      event.preventDefault();
      event.stopPropagation();
      const value = selected.source
        ? "<" + selected.name + " /> (" + selected.source + ")"
        : "<" + selected.name + " />";
      const copied = await copyText(value);
      if (copied) notify.success("Copied " + selected.name);
      else notify.error("Could not copy component name.");
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("click", handleKeyCopy, true);

    return () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("click", handleKeyCopy, true);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [enabled]);

  if (!enabled || !target) return null;

  return (
    <div data-inspector-overlay="true" aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9998]">
      <div
        className="absolute rounded-sm border-2 border-dashed border-fuchsia-500 bg-fuchsia-500/[0.06] shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
        style={{
          top: target.rect.top,
          left: target.rect.left,
          width: target.rect.width,
          height: target.rect.height,
        }}
      />
      <div
        className="absolute max-w-[min(90vw,620px)] truncate rounded-md border border-fuchsia-400 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-white shadow-xl"
        style={{
          top: Math.max(8, target.rect.top - 34),
          left: Math.max(8, Math.min(target.rect.left, window.innerWidth - 300)),
        }}
      >
        &lt;{target.name} /&gt;{target.source ? " · " + target.source : ""}
        {!target.source && <span className="ml-2 font-normal text-slate-300">· Alt + click to copy</span>}
      </div>
    </div>
  );
}
