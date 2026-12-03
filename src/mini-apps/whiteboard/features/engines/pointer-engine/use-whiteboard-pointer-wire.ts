// ============================================================================
// SA-WB-POINTER-WIRE-ENGINE
// Owns direct wire pointer events from edge press through release or cancel.
// The canvas only forwards events; this hook keeps pointer capture and hit tests
// out of the large React Flow coordinator.
// ============================================================================

"use client";

import { useCallback, useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { Edge, Connection } from "@xyflow/react";
import type { WhiteboardWireType } from "../../wire-system/wire.types";
import type {
  WhiteboardEdgeAnchors,
  WhiteboardFlowNode,
} from "../../node-system/node.types";
import { getWhiteboardNodeCapabilities } from "../../node-system/node-behavior";
import {
  canCreateWhiteboardWire,
} from "../connection-engine";
import {
  findNearestNodeRim,
  paintConnectTarget,
  paintRimHover,
} from "../interaction-engine";
import {
  beginWhiteboardPointerSession,
  cancelWhiteboardPointerSession,
  finishWhiteboardPointerSession,
  moveWhiteboardPointerSession,
} from "./pointer-session.engine";
import type { WhiteboardPointerSession } from "./pointer-session.engine";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

interface WhiteboardPointerWireOptions {
  shellRef: RefObject<HTMLDivElement | null>;
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  activeTool: "select" | "connect";
  selectedWireType: WhiteboardWireType;
  zoom: number;
  onConnect: (connection: Connection, anchors?: WhiteboardEdgeAnchors) => void;
  onPreviewChange: (
    preview: { x1: number; y1: number; x2: number; y2: number } | null,
  ) => void;
}

const POINTER_WIRE_HIT_SIZE = 10;

export function useWhiteboardPointerWire({
  shellRef,
  nodes,
  edges,
  activeTool,
  selectedWireType,
  zoom,
  onConnect,
  onPreviewChange,
}: WhiteboardPointerWireOptions) {
  const sessionRef = useRef<WhiteboardPointerSession | null>(null);

  // SA-WB-RIM-HOVER-RESET — a different tool must not leave a stale write-ready glow behind.
  useEffect(() => {
    if (activeTool !== "select") paintRimHover(null);
  }, [activeTool]);

  const getNodeElements = useCallback(() => (
    shellRef.current?.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    ) ?? []
  ), [shellRef]);

  // SA-WB-POINTER-DOWN — only the outside rim starts a wire gesture.
  const onPointerDown = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    if (event.button !== 0 || activeTool !== "select") return false;

    reportWhiteboardEngineActivity("pointer");

    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) {
      return false;
    }

    const elements = getNodeElements();
    const hit = findNearestNodeRim(
      elements,
      event.clientX,
      event.clientY,
      POINTER_WIRE_HIT_SIZE,
      zoom,
    );
    if (!hit) return false;

    const sourceNode = nodes.find((node) => node.id === hit.id);
    if (!getWhiteboardNodeCapabilities(sourceNode)?.canStartWire) return false;

    // Structure wires always leave the bottom, matching the saved right-angle route.
    const sourceRect = hit.element.getBoundingClientRect();
    const usesStructureAnchor = selectedWireType === "structure"
      && sourceNode?.type === "whiteboard";
    const sourceSide = usesStructureAnchor ? "bottom" : hit.side;
    const sourceOffset = usesStructureAnchor ? 0 : hit.offset;
    const sourceClientX = usesStructureAnchor
      ? sourceRect.left + sourceRect.width / 2
      : hit.anchorX;
    const sourceClientY = usesStructureAnchor ? sourceRect.bottom : hit.anchorY;

    event.preventDefault();
    event.stopPropagation();
    paintRimHover(null);
    sessionRef.current = beginWhiteboardPointerSession({
      pointerId: event.pointerId,
      sourceNodeId: hit.id,
      sourceSide,
      sourceOffset,
      sourceClientX,
      sourceClientY,
    });
    event.currentTarget.setPointerCapture(event.pointerId);

    const shell = shellRef.current;
    if (shell) {
      const bounds = shell.getBoundingClientRect();
      onPreviewChange({
        x1: sourceClientX - bounds.left,
        y1: sourceClientY - bounds.top,
        x2: event.clientX - bounds.left,
        y2: event.clientY - bounds.top,
      });
    }
    return true;
  }, [activeTool, getNodeElements, nodes, onPreviewChange, selectedWireType, shellRef, zoom]);

  // SA-WB-POINTER-MOVE — update only the preview; saved graph data stays untouched.
  const onPointerMove = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    if (event.buttons !== 0 || sessionRef.current) {
      reportWhiteboardEngineActivity("pointer");
    }

    const current = sessionRef.current;
    if (!current) {
      // SA-WB-RIM-READY-HOVER — light the full node border only when this rim can start a wire.
      if (activeTool !== "select" || event.buttons !== 0) {
        paintRimHover(null);
        return false;
      }

      const hoverHit = findNearestNodeRim(
        getNodeElements(),
        event.clientX,
        event.clientY,
        POINTER_WIRE_HIT_SIZE,
        zoom,
      );
      const hoverNode = hoverHit
        ? nodes.find((node) => node.id === hoverHit.id)
        : undefined;
      paintRimHover(
        hoverHit && getWhiteboardNodeCapabilities(hoverNode)?.canStartWire
          ? hoverHit
          : null,
      );
      return false;
    }
    if (current.pointerId !== event.pointerId) return false;

    const next = moveWhiteboardPointerSession(
      current,
      event.pointerId,
      event.clientX,
      event.clientY,
    );
    sessionRef.current = next;

    const shell = shellRef.current;
    if (!shell) return true;
    const bounds = shell.getBoundingClientRect();
    onPreviewChange({
      x1: next.sourceClientX - bounds.left,
      y1: next.sourceClientY - bounds.top,
      x2: event.clientX - bounds.left,
      y2: event.clientY - bounds.top,
    });

    const targetHit = findNearestNodeRim(
      getNodeElements(),
      event.clientX,
      event.clientY,
      POINTER_WIRE_HIT_SIZE,
      zoom,
    );
    const targetId = targetHit
      && targetHit.id !== next.sourceNodeId
      && canCreateWhiteboardWire(next.sourceNodeId, targetHit.id, edges, nodes)
      ? targetHit.id
      : null;
    paintConnectTarget(shell, targetId);
    return true;
  }, [edges, getNodeElements, nodes, onPreviewChange, shellRef, zoom]);

  // SA-WB-POINTER-UP — finish only on a valid outside rim and save one connection.
  const onPointerUp = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = finishWhiteboardPointerSession(
      sessionRef.current,
      event.pointerId,
    );
    if (!session) return;

    reportWhiteboardEngineActivity("pointer");
    sessionRef.current = cancelWhiteboardPointerSession(
      sessionRef.current,
      event.pointerId,
    );
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.preventDefault();
    event.stopPropagation();
    onPreviewChange(null);
    paintConnectTarget(shellRef.current, null);
    paintRimHover(null);

    const targetHit = findNearestNodeRim(
      getNodeElements(),
      event.clientX,
      event.clientY,
      POINTER_WIRE_HIT_SIZE,
      zoom,
    );
    if (
      !targetHit
      || targetHit.id === session.sourceNodeId
      || !canCreateWhiteboardWire(
        session.sourceNodeId,
        targetHit.id,
        edges,
        nodes,
      )
    ) return;

    if (!getWhiteboardNodeCapabilities(
      nodes.find((node) => node.id === targetHit.id),
    )?.canReceiveWire) return;

    onConnect(
      {
        source: session.sourceNodeId,
        sourceHandle: "free-" + session.sourceSide,
        target: targetHit.id,
        targetHandle: targetHit.isSpine
          ? "spine-target-" + targetHit.side
          : "target-free-" + targetHit.side,
      },
      {
        source: { side: session.sourceSide, offset: session.sourceOffset },
        target: { side: targetHit.side, offset: targetHit.offset },
      },
    );
  }, [edges, getNodeElements, nodes, onConnect, onPreviewChange, shellRef, zoom]);

  // SA-WB-POINTER-CANCEL — cancelled gestures never create saved wires.
  const onPointerCancel = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!sessionRef.current || sessionRef.current.pointerId !== event.pointerId) {
      return;
    }

    reportWhiteboardEngineActivity("pointer");
    sessionRef.current = cancelWhiteboardPointerSession(
      sessionRef.current,
      event.pointerId,
    );
    onPreviewChange(null);
    paintConnectTarget(shellRef.current, null);
    paintRimHover(null);
  }, [onPreviewChange, shellRef]);

  // SA-WB-RIM-HOVER-LEAVE — remove the ready signal when the pointer leaves the board.
  const onPointerLeave = useCallback(() => {
    if (sessionRef.current) return;
    paintRimHover(null);
  }, []);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    hasActiveSession: () => sessionRef.current !== null,
  };
}
