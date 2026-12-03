// ============================================================================
// SA-WB-INTERACTION-ENGINE
// Owns the two-click Connect tool, its source/target steps, and Escape cancel.
// The canvas forwards events and displays the message; this hook decides intent.
// ============================================================================

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { Connection, Edge } from "@xyflow/react";
import type {
  WhiteboardEdgeAnchors,
  WhiteboardFlowNode,
} from "../../node-system/node.types";
import type { WhiteboardWireType } from "../../wire-system/wire.types";
import { getWhiteboardNodeCapabilities } from "../../node-system/node-behavior";
import { canCreateWhiteboardWire } from "../connection-engine";
import {
  beginWhiteboardConnection,
  cancelWhiteboardConnection,
  createWhiteboardInteractionState,
} from "./interaction-controller.engine";
import { getFacingNodeAnchor } from "./hit-test/hit-test.engine";
import {
  paintConnectSource,
  paintConnectTarget,
} from "./visual-feedback/interaction-feedback.engine";
import type { WhiteboardInteractionState } from "./gesture-control/gesture.types";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

interface WhiteboardConnectInteractionOptions {
  shellRef: RefObject<HTMLDivElement | null>;
  activeTool: "select" | "connect";
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  selectedWireType: WhiteboardWireType;
  zoom: number;
  onConnect: (connection: Connection, anchors?: WhiteboardEdgeAnchors) => void;
  onPreviewChange: (
    preview: { x1: number; y1: number; x2: number; y2: number } | null,
  ) => void;
}

export function useWhiteboardConnectInteraction({
  shellRef,
  activeTool,
  nodes,
  edges,
  selectedWireType,
  zoom,
  onConnect,
  onPreviewChange,
}: WhiteboardConnectInteractionOptions) {
  const interactionRef = useRef<WhiteboardInteractionState>(
    createWhiteboardInteractionState(),
  );
  const [message, setMessage] = useState("");

  const findNodeElement = useCallback((nodeId: string): HTMLElement | null => {
    const elements = shellRef.current?.querySelectorAll<HTMLElement>(
      ".react-flow__node[data-id]",
    );
    return Array.from(elements ?? []).find(
      (element) => element.dataset.id === nodeId,
    ) ?? null;
  }, [shellRef]);

  // SA-WB-CONNECT-CANCEL — one reset clears the source, preview, and glow together.
  const clearConnection = useCallback(() => {
    interactionRef.current = cancelWhiteboardConnection();
    onPreviewChange(null);
    paintConnectSource(shellRef.current, null);
    paintConnectTarget(shellRef.current, null);
  }, [onPreviewChange, shellRef]);

  useEffect(() => {
    clearConnection();
    setMessage(activeTool === "connect"
      ? "Click a source block, then a target. Press Esc to cancel."
      : "");
  }, [activeTool, clearConnection]);

  // Escape gives people a clean exit from a half-finished wire.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape"
        || activeTool !== "connect"
        || !interactionRef.current.sourceNodeId
      ) return;

      const target = event.target as HTMLElement | null;
      const isTyping = target?.isContentEditable
        || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      if (isTyping) return;

      event.preventDefault();
      clearConnection();
      setMessage("Connection cancelled.");
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTool, clearConnection]);

  // SA-WB-CONNECT-CLICK — first click chooses a source; second click chooses its target.
  const onPointerDown = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    if (event.button !== 0 || activeTool !== "connect") return false;

    reportWhiteboardEngineActivity("interaction");
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, [contenteditable='true']")) {
      return false;
    }

    const targetElement = target.closest<HTMLElement>(".react-flow__node[data-id]");
    if (!targetElement) {
      if (interactionRef.current.sourceNodeId) {
        clearConnection();
        setMessage("Connection cancelled. Choose a source block to start again.");
      }
      return false;
    }

    const targetId = targetElement.dataset.id;
    if (!targetId) return false;

    event.preventDefault();
    event.stopPropagation();

    const current = interactionRef.current;
    if (current.phase === "idle" || !current.sourceNodeId) {
      const sourceNode = nodes.find((node) => node.id === targetId);
      if (!getWhiteboardNodeCapabilities(sourceNode)?.canStartWire) {
        setMessage("This block can receive a wire, but it cannot start one.");
        return true;
      }

      const next = beginWhiteboardConnection(current, targetId);
      if (next.phase === "idle") {
        clearConnection();
        setMessage("Connection cancelled.");
        return true;
      }

      interactionRef.current = next;
      paintConnectSource(shellRef.current, targetId);
      setMessage("Source selected. Now click the block you want to connect to.");
      return true;
    }

    const sourceId = current.sourceNodeId;
    if (sourceId === targetId) {
      clearConnection();
      setMessage("Connection cancelled.");
      return true;
    }
    if (!canCreateWhiteboardWire(sourceId, targetId, edges, nodes)) {
      setMessage("These blocks cannot be connected. Choose another target.");
      return true;
    }

    const sourceElement = findNodeElement(sourceId);
    if (!sourceElement) {
      clearConnection();
      setMessage("The source block is no longer on the board. Start again.");
      return true;
    }

    const sourceNode = nodes.find((node) => node.id === sourceId);
    const targetNode = nodes.find((node) => node.id === targetId);
    const sourceRect = sourceElement.getBoundingClientRect();
    const targetRect = targetElement.getBoundingClientRect();
    const isSpineTarget = Boolean(
      targetElement.querySelector(".whiteboard-spine-hit-area"),
    );
    const useStructureDefaults = selectedWireType === "structure"
      && sourceNode?.type === "whiteboard"
      && targetNode?.type === "whiteboard"
      && targetNode.data.kind !== "root"
      && targetNode.data.kind !== "ring";

    const sourceScreenAnchor = useStructureDefaults
      ? {
          side: "bottom" as const,
          offset: 0,
          clientX: sourceRect.left + sourceRect.width / 2,
          clientY: sourceRect.bottom,
        }
      : getFacingNodeAnchor(sourceRect, targetRect, zoom);
    const targetScreenAnchor = getFacingNodeAnchor(
      targetRect,
      sourceRect,
      zoom,
      isSpineTarget,
    );
    const sourceAnchor = {
      side: sourceScreenAnchor.side,
      offset: sourceScreenAnchor.offset,
    };
    const targetAnchor = {
      side: targetScreenAnchor.side,
      offset: targetScreenAnchor.offset,
    };

    onConnect(
      {
        source: sourceId,
        sourceHandle: "free-" + sourceAnchor.side,
        target: targetId,
        targetHandle: isSpineTarget
          ? "spine-target-" + targetAnchor.side
          : "target-free-" + targetAnchor.side,
      },
      { source: sourceAnchor, target: targetAnchor },
    );
    clearConnection();
    setMessage("Connection added.");
    return true;
  }, [
    activeTool,
    clearConnection,
    edges,
    findNodeElement,
    nodes,
    onConnect,
    selectedWireType,
    shellRef,
    zoom,
  ]);

  // SA-WB-CONNECT-PREVIEW — preview and target glow use the same source anchor rules.
  const onPointerMove = useCallback((
    event: ReactPointerEvent<HTMLDivElement>,
  ): boolean => {
    const sourceId = interactionRef.current.sourceNodeId;
    const shell = shellRef.current;
    if (activeTool !== "connect" || !sourceId || !shell) {
      paintConnectTarget(shell, null);
      return false;
    }

    reportWhiteboardEngineActivity("interaction");
    const sourceElement = findNodeElement(sourceId);
    if (!sourceElement) return true;
    const sourceRect = sourceElement.getBoundingClientRect();
    const pointerRect = {
      left: event.clientX,
      right: event.clientX,
      top: event.clientY,
      bottom: event.clientY,
      width: 0,
      height: 0,
    } as DOMRect;
    const sourceNode = nodes.find((node) => node.id === sourceId);
    const isStructureWire = selectedWireType === "structure"
      && sourceNode?.type === "whiteboard";
    const anchor = isStructureWire
      ? {
          clientX: sourceRect.left + sourceRect.width / 2,
          clientY: sourceRect.bottom,
        }
      : getFacingNodeAnchor(sourceRect, pointerRect, zoom);
    const bounds = shell.getBoundingClientRect();

    onPreviewChange({
      x1: anchor.clientX - bounds.left,
      y1: anchor.clientY - bounds.top,
      x2: event.clientX - bounds.left,
      y2: event.clientY - bounds.top,
    });

    const hoveredNode = targetFromEvent(event);
    const hoveredId = hoveredNode?.dataset.id;
    // SA-WB-VALID-RECEIVER-HOVER — only a receiver allowed by the shared gatekeeper gets the glow.
    const readyTargetId = hoveredId
      && hoveredId !== sourceId
      && canCreateWhiteboardWire(sourceId, hoveredId, edges, nodes)
      ? hoveredId
      : null;
    paintConnectTarget(shell, readyTargetId);
    return true;
  }, [activeTool, edges, findNodeElement, nodes, onPreviewChange, selectedWireType, shellRef, zoom]);

  const onPointerLeave = useCallback(() => {
    onPreviewChange(null);
    paintConnectTarget(shellRef.current, null);
  }, [onPreviewChange, shellRef]);

  return { message, onPointerDown, onPointerMove, onPointerLeave };
}

function targetFromEvent(
  event: ReactPointerEvent<HTMLDivElement>,
): HTMLElement | null {
  return (event.target as HTMLElement).closest<HTMLElement>(
    ".react-flow__node[data-id]",
  );
}
