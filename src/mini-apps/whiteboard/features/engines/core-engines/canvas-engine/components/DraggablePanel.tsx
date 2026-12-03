"use client";

// ============================================================================
// SA-WB-MAGNETIC-DRAGGABLE-PANEL
// Pulls the toolbar, tree, and block palette toward nearby workspace edges.
// Each panel keeps its own saved position, so the board feels familiar next time.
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

interface DragStart {
  x: number;
  y: number;
  offset: PanelOffset;
  bounds: DOMRect;
  workspace: DOMRect;
  workspaceElement: HTMLElement;
}

interface PanelPosition {
  left: number;
  top: number;
  snapEdges: string[];
  pullProgress: number;
}

const STORAGE_PREFIX = "whiteboard-panel-position:";
const MAGNETIC_ZONE = 160;
const MAGNETIC_STRENGTH = 0.9;
const SNAP_LANDING_DURATION = 520;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type MagneticEdge = "left" | "right" | "top" | "bottom";

interface AllowedMagneticEdges {
  horizontal: {
    start: MagneticEdge | null;
    end: MagneticEdge | null;
  };
  vertical: {
    start: MagneticEdge | null;
    end: MagneticEdge | null;
  };
}

// Each panel only feels the edges that match its home position.
function getAllowedMagneticEdges(panelId: string): AllowedMagneticEdges {
  const noHorizontalPull = { start: null, end: null };
  const noVerticalPull = { start: null, end: null };

  if (panelId === "toolbar") {
    return {
      horizontal: noHorizontalPull,
      vertical: { start: "top", end: "bottom" },
    };
  }

  if (panelId === "palette") {
    return {
      horizontal: { start: null, end: "right" },
      vertical: noVerticalPull,
    };
  }

  if (panelId === "tree" || panelId === "engine-activity") {
    return {
      horizontal: { start: "left", end: null },
      vertical: noVerticalPull,
    };
  }

  return {
    horizontal: noHorizontalPull,
    vertical: noVerticalPull,
  };
}

// Pull only toward an allowed edge; a forbidden edge has no magnetic force.
function pullTowardEdge(
  position: number,
  maxPosition: number,
  allowedStart: MagneticEdge | null,
  allowedEnd: MagneticEdge | null,
): { position: number; edge: MagneticEdge | null; distance: number } {
  const distanceToStart = allowedStart ? position : Number.POSITIVE_INFINITY;
  const distanceToEnd = allowedEnd
    ? maxPosition - position
    : Number.POSITIVE_INFINITY;
  const useStart = distanceToStart <= distanceToEnd;
  const distance = Math.min(distanceToStart, distanceToEnd);

  if (distance > MAGNETIC_ZONE) {
    return { position, edge: null, distance };
  }

  const progress = 1 - distance / MAGNETIC_ZONE;
  const strength = progress * progress * MAGNETIC_STRENGTH;

  if (useStart && allowedStart) {
    return {
      position: position * (1 - strength),
      edge: allowedStart,
      distance,
    };
  }

  if (allowedEnd) {
    return {
      position: maxPosition - (maxPosition - position) * (1 - strength),
      edge: allowedEnd,
      distance,
    };
  }

  return { position, edge: null, distance: Number.POSITIVE_INFINITY };
}

function getMagneticPosition(
  left: number,
  top: number,
  maxLeft: number,
  maxTop: number,
  shouldSnap: boolean,
  allowedEdges: AllowedMagneticEdges,
): PanelPosition {
  const horizontal = pullTowardEdge(
    left,
    maxLeft,
    allowedEdges.horizontal.start,
    allowedEdges.horizontal.end,
  );
  const vertical = pullTowardEdge(
    top,
    maxTop,
    allowedEdges.vertical.start,
    allowedEdges.vertical.end,
  );
  const snapEdges = [horizontal.edge, vertical.edge]
    .filter((edge): edge is MagneticEdge => Boolean(edge));
  const nearestAllowedDistance = Math.min(
    horizontal.distance,
    vertical.distance,
  );
  const pullProgress = Number.isFinite(nearestAllowedDistance)
    ? Math.max(0, 1 - nearestAllowedDistance / MAGNETIC_ZONE)
    : 0;

  let nextLeft = horizontal.position;
  let nextTop = vertical.position;

  // Releasing inside an allowed magnetic zone locks the panel to that edge.
  if (shouldSnap) {
    if (horizontal.edge === "left") nextLeft = 0;
    if (horizontal.edge === "right") nextLeft = maxLeft;
    if (vertical.edge === "top") nextTop = 0;
    if (vertical.edge === "bottom") nextTop = maxTop;
  }

  return {
    left: clamp(nextLeft, 0, maxLeft),
    top: clamp(nextTop, 0, maxTop),
    snapEdges,
    pullProgress,
  };
}

export function DraggablePanel({
  panelId,
  className,
  children,
}: DraggablePanelProps) {
  const dragStart = useRef<DragStart | null>(null);
  const landingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [offset, setOffset] = useState<PanelOffset>({ x: 0, y: 0 });
  const [isReady, setIsReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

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
      window.localStorage.setItem(
        STORAGE_PREFIX + panelId,
        JSON.stringify(offset),
      );
    } catch {
      // The panel still moves for this session when storage is unavailable.
    }
  }, [isReady, offset, panelId]);

  useEffect(() => () => {
    if (landingTimer.current) clearTimeout(landingTimer.current);
  }, []);

  const getPosition = (
    event: PointerEvent<HTMLDivElement>,
    start: DragStart,
    shouldSnap: boolean,
  ) => {
    const maxLeft = Math.max(0, start.workspace.width - start.bounds.width);
    const maxTop = Math.max(0, start.workspace.height - start.bounds.height);
    const rawLeft = clamp(
      start.bounds.left - start.workspace.left + event.clientX - start.x,
      0,
      maxLeft,
    );
    const rawTop = clamp(
      start.bounds.top - start.workspace.top + event.clientY - start.y,
      0,
      maxTop,
    );

    return getMagneticPosition(
      rawLeft,
      rawTop,
      maxLeft,
      maxTop,
      shouldSnap,
      getAllowedMagneticEdges(panelId),
    );
  };

  const applyPosition = (position: PanelPosition, start: DragStart) => {
    setOffset({
      x: start.offset.x + position.left
        - (start.bounds.left - start.workspace.left),
      y: start.offset.y + position.top
        - (start.bounds.top - start.workspace.top),
    });
    start.workspaceElement.dataset.magneticEdges = position.snapEdges.join(" ");
    start.workspaceElement.style.setProperty(
      "--wb-magnetic-intensity",
      String(position.pullProgress),
    );
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.closest("[data-panel-drag-handle]")) return;
    if (target.closest("[data-panel-drag-ignore]")) return;
    if (event.button !== 0 || !event.isPrimary) return;

    const workspace = event.currentTarget.closest<HTMLElement>(".whiteboard-workspace");
    if (!workspace) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    if (landingTimer.current) clearTimeout(landingTimer.current);
    workspace.dataset.magneticEdges = "";
    workspace.dataset.magneticLanded = "false";
    workspace.style.setProperty("--wb-magnetic-intensity", "0");
    setIsDragging(true);

    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      offset,
      bounds: event.currentTarget.getBoundingClientRect(),
      workspace: workspace.getBoundingClientRect(),
      workspaceElement: workspace,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start) return;

    applyPosition(getPosition(event, start, false), start);
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start) return;

    const finalPosition = getPosition(event, start, true);
    applyPosition(finalPosition, start);
    dragStart.current = null;
    setIsDragging(false);

    if (finalPosition.snapEdges.length > 0) {
      start.workspaceElement.dataset.magneticLanded = "true";
      landingTimer.current = setTimeout(() => {
        start.workspaceElement.dataset.magneticLanded = "false";
        start.workspaceElement.dataset.magneticEdges = "";
        start.workspaceElement.style.setProperty("--wb-magnetic-intensity", "0");
      }, SNAP_LANDING_DURATION);
    } else {
      start.workspaceElement.dataset.magneticLanded = "false";
      start.workspaceElement.dataset.magneticEdges = "";
      start.workspaceElement.style.setProperty("--wb-magnetic-intensity", "0");
    }
  };

  return (
    <div
      data-component-id={"SA-WB-MOVABLE-" + panelId.toUpperCase()}
      data-inspector-name={"Magnetic movable Whiteboard " + panelId}
      className={className + (isDragging ? " is-dragging" : "")}
      data-dragging={isDragging}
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
