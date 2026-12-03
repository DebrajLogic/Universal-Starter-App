"use client";

// ============================================================================
// SA-WB-DRAGGABLE-PANEL
// Lets people move the toolbar, tree, and block palette out of the way.
// Each panel remembers its own position so the workspace stays familiar.
// ============================================================================
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";

interface DraggablePanelProps {
  panelId: string;
  className: string;
  children: ReactNode;
}

interface PanelOffset {
  x: number;
  y: number;
}

const STORAGE_PREFIX = "whiteboard-panel-position:";

export function DraggablePanel({
  panelId,
  className,
  children,
}: DraggablePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number; offset: PanelOffset } | null>(null);
  const [offset, setOffset] = useState<PanelOffset>({ x: 0, y: 0 });
  const [isReady, setIsReady] = useState(false);

  // Restore this panel's last position without changing the board's saved data.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PREFIX + panelId);
      if (saved) {
        const parsed = JSON.parse(saved) as PanelOffset;
        if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          setOffset(parsed);
        }
      }
    } catch {
      // A blocked or damaged preference must never stop the board from opening.
    }
    setIsReady(true);
  }, [panelId]);

  useEffect(() => {
    if (!isReady) return;
    try {
      window.localStorage.setItem(STORAGE_PREFIX + panelId, JSON.stringify(offset));
    } catch {
      // The panel still moves for this session when storage is unavailable.
    }
  }, [isReady, offset, panelId]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.closest("[data-panel-drag-handle]")) return;
    if (event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      offset,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const bounds = panelRef.current?.getBoundingClientRect();
    const deltaX = event.clientX - dragStart.current.x;
    const deltaY = event.clientY - dragStart.current.y;
    const minX = bounds ? 8 - bounds.left : -window.innerWidth;
    const maxX = bounds ? window.innerWidth - 48 - bounds.right : window.innerWidth;
    const minY = bounds ? 8 - bounds.top : -window.innerHeight;
    const maxY = bounds ? window.innerHeight - 48 - bounds.bottom : window.innerHeight;
    setOffset({
      x: dragStart.current.offset.x + Math.min(maxX, Math.max(minX, deltaX)),
      y: dragStart.current.offset.y + Math.min(maxY, Math.max(minY, deltaY)),
    });
  };

  const stopDragging = () => {
    dragStart.current = null;
  };

  return (
    <div
      ref={panelRef}
      data-component-id={"SA-WB-MOVABLE-" + panelId.toUpperCase()}
      data-inspector-name={"Movable Whiteboard " + panelId}
      className={className}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) ${panelId === "toolbar" ? "translateX(-50%)" : ""}`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      {children}
    </div>
  );
}
