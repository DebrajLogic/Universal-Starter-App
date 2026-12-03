// ============================================================================
// SA-WB-WIRE-CONFIG
// Keeps each wire's color, weight, label, and renderer in one clear place.
// ============================================================================
import type {
  WhiteboardWireEdgeType,
  WhiteboardWireType,
} from "./wire.types";

export const DEFAULT_WHITEBOARD_WIRE_TYPE: WhiteboardWireType = "structure";

// Keep the hanging drop short so the wire turns right close to its parent.
export const STRUCTURE_WIRE_DROP = 24;

export const WHITEBOARD_WIRE_TYPES = [
  "structure",
  "function",
  "other",
] as const satisfies readonly WhiteboardWireType[];

export interface WhiteboardWireStyle {
  label: string;
  detail: string;
  color: string;
  strokeWidth: number;
  edgeType: WhiteboardWireEdgeType;
}

export const WHITEBOARD_WIRE_STYLES: Record<
  WhiteboardWireType,
  WhiteboardWireStyle
> = {
  structure: {
    label: "Structure",
    detail: "Thick yellow · right-angle route",
    color: "#EABF35",
    strokeWidth: 5,
    edgeType: "structureWire",
  },
  function: {
    label: "Function",
    detail: "Purple · smooth route",
    color: "#A78BFA",
    strokeWidth: 3,
    edgeType: "functionWire",
  },
  other: {
    label: "Other wire",
    detail: "Thin · style to be decided",
    color: "#94A3B8",
    strokeWidth: 1.5,
    edgeType: "otherWire",
  },
};

export function isWhiteboardWireType(
  value: unknown,
): value is WhiteboardWireType {
  return value === "structure"
    || value === "function"
    || value === "other";
}

export function getWhiteboardWireStyle(
  wireType: WhiteboardWireType,
): WhiteboardWireStyle {
  return WHITEBOARD_WIRE_STYLES[wireType];
}

export function getWhiteboardWireEdgeType(
  wireType: WhiteboardWireType,
): WhiteboardWireEdgeType {
  return WHITEBOARD_WIRE_STYLES[wireType].edgeType;
}
