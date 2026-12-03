// ============================================================================
// SA-WB-WIRE-ROUTING
// Gives structure wires clear right-angle turns while other wires stay smooth.
// ============================================================================
import { Position } from "@xyflow/react";
import type { WhiteboardEdgeAnchor } from "../node-system/node.types";
import type { WhiteboardWireRouting } from "./wire.types";

export interface WhiteboardWireGeometry {
  path: string;
  labelX: number;
  labelY: number;
}

function getDirection(position: Position): { x: number; y: number } {
  switch (position) {
    case Position.Left: return { x: -1, y: 0 };
    case Position.Right: return { x: 1, y: 0 };
    case Position.Top: return { x: 0, y: -1 };
    case Position.Bottom: return { x: 0, y: 1 };
    default: return { x: 1, y: 0 };
  }
}

export function applyWhiteboardAnchorOffset(
  x: number,
  y: number,
  anchor?: WhiteboardEdgeAnchor,
): { x: number; y: number } {
  if (!anchor) return { x, y };

  if (anchor.side === "left" || anchor.side === "right") {
    return { x, y: y + anchor.offset };
  }

  return { x: x + anchor.offset, y };
}

export function getWhiteboardWireGeometry(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  sourcePosition: Position,
  targetPosition: Position,
  routing: WhiteboardWireRouting,
): WhiteboardWireGeometry {
  const distance = Math.hypot(targetX - sourceX, targetY - sourceY);

  if (routing === "orthogonal") {
    const sourceDirection = getDirection(sourcePosition);
    const targetDirection = getDirection(targetPosition);
    const verticalDirection = sourceDirection.y
      || (targetY >= sourceY ? 1 : -1);
    const firstBendY = sourceY + verticalDirection * 48;
    const approachX = targetX + targetDirection.x * 42;
    const approachY = targetY + targetDirection.y * 42;
    const path = [
      "M", sourceX, sourceY,
      "L", sourceX, firstBendY,
      "L", approachX, firstBendY,
      "L", approachX, approachY,
      "L", targetX, targetY,
    ].join(" ");

    return {
      path,
      labelX: (sourceX + approachX) / 2,
      labelY: firstBendY,
    };
  }

  const pull = Math.max(34, Math.min(170, distance * 0.4));
  const sourceDirection = getDirection(sourcePosition);
  const targetDirection = getDirection(targetPosition);
  const controlOneX = sourceX + sourceDirection.x * pull;
  const controlOneY = sourceY + sourceDirection.y * pull;
  const controlTwoX = targetX + targetDirection.x * pull;
  const controlTwoY = targetY + targetDirection.y * pull;
  const path = [
    "M", sourceX, sourceY,
    "C", controlOneX, controlOneY,
    controlTwoX, controlTwoY,
    targetX, targetY,
  ].join(" ");

  return {
    path,
    labelX: (sourceX + 3 * controlOneX + 3 * controlTwoX + targetX) / 8,
    labelY: (sourceY + 3 * controlOneY + 3 * controlTwoY + targetY) / 8,
  };
}
