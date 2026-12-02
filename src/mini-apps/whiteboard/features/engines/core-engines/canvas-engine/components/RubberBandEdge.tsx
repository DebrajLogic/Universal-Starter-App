"use client";

// ============================================================================
// SA-WB-RUBBER-BAND-EDGE
// Routes each wire around nearby blocks so connections stay clear as the board moves.
// No curve handles are shown; the wire bends on its own like an elastic band.
// ============================================================================
import { useMemo } from "react";
import {
  BaseEdge,
  Position,
  getSmoothStepPath,
  useNodes,
} from "@xyflow/react";
import type { EdgeProps, Node } from "@xyflow/react";

const GRID_SIZE = 24;
const OBSTACLE_PADDING = 18;
const ROUTE_MARGIN = 480;
const MAX_ROUTE_STEPS = 9000;

interface Point {
  x: number;
  y: number;
}

interface GridPoint {
  column: number;
  row: number;
}

interface Obstacle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface QueueItem {
  key: string;
  score: number;
}

class MinPriorityQueue {
  private items: QueueItem[] = [];

  push(item: QueueItem) {
    this.items.push(item);
    let index = this.items.length - 1;

    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].score <= item.score) break;
      this.items[index] = this.items[parent];
      index = parent;
    }

    this.items[index] = item;
  }

  pop(): QueueItem | undefined {
    if (this.items.length === 0) return undefined;

    const first = this.items[0];
    const last = this.items.pop();
    if (!last || this.items.length === 0) return first;

    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      if (left >= this.items.length) break;

      const child = right < this.items.length
        && this.items[right].score < this.items[left].score
        ? right
        : left;

      if (this.items[child].score >= last.score) break;
      this.items[index] = this.items[child];
      index = child;
    }

    this.items[index] = last;
    return first;
  }

  get size() {
    return this.items.length;
  }
}

function getAbsolutePosition(
  node: Node,
  nodesById: Map<string, Node>,
): Point {
  let x = node.position.x;
  let y = node.position.y;
  let parentId = node.parentId;
  const visited = new Set<string>();

  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = nodesById.get(parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    parentId = parent.parentId;
  }

  return { x, y };
}

function getObstacles(
  nodes: Node[],
  source: string,
  target: string,
  bounds: Obstacle,
): Obstacle[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  return nodes
    .filter((node) =>
      node.id !== source
      && node.id !== target
      && !node.hidden,
    )
    .map((node) => {
      const position = getAbsolutePosition(node, nodesById);
      const width = node.measured?.width
        ?? node.width
        ?? (Number(node.style?.width) || 160);
      const height = node.measured?.height
        ?? node.height
        ?? (Number(node.style?.height) || 72);

      return {
        left: position.x - OBSTACLE_PADDING,
        right: position.x + width + OBSTACLE_PADDING,
        top: position.y - OBSTACLE_PADDING,
        bottom: position.y + height + OBSTACLE_PADDING,
      };
    })
    .filter((item) =>
      item.right >= bounds.left
      && item.left <= bounds.right
      && item.bottom >= bounds.top
      && item.top <= bounds.bottom,
    );
}

function pointKey(point: GridPoint) {
  return point.column + "," + point.row;
}

function parsePointKey(key: string): GridPoint {
  const [column, row] = key.split(",").map(Number);
  return { column, row };
}

function findOpenGridPoint(
  point: Point,
  isBlocked: (point: GridPoint) => boolean,
): GridPoint {
  const origin = {
    column: Math.round(point.x / GRID_SIZE),
    row: Math.round(point.y / GRID_SIZE),
  };

  if (!isBlocked(origin)) return origin;

  for (let radius = 1; radius <= 12; radius += 1) {
    for (let column = -radius; column <= radius; column += 1) {
      for (let row = -radius; row <= radius; row += 1) {
        if (Math.max(Math.abs(column), Math.abs(row)) !== radius) continue;
        const candidate = {
          column: origin.column + column,
          row: origin.row + row,
        };
        if (!isBlocked(candidate)) return candidate;
      }
    }
  }

  return origin;
}

function simplifyPoints(points: Point[]): Point[] {
  const unique = points.filter((point, index) =>
    index === 0
    || Math.abs(point.x - points[index - 1].x) > 0.5
    || Math.abs(point.y - points[index - 1].y) > 0.5,
  );

  return unique.filter((point, index) => {
    if (index === 0 || index === unique.length - 1) return true;
    const previous = unique[index - 1];
    const next = unique[index + 1];
    return Math.abs(
      (point.x - previous.x) * (next.y - point.y)
      - (point.y - previous.y) * (next.x - point.x),
    ) > 0.5;
  });
}

function roundedPath(points: Point[]): string {
  if (points.length < 2) return "";

  let path = "M " + points[0].x + " " + points[0].y;

  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const next = points[index + 1];
    const incomingLength = Math.hypot(
      current.x - previous.x,
      current.y - previous.y,
    );
    const outgoingLength = Math.hypot(
      next.x - current.x,
      next.y - current.y,
    );
    const radius = Math.min(18, incomingLength / 2, outgoingLength / 2);
    const incoming = {
      x: current.x - ((current.x - previous.x) / incomingLength) * radius,
      y: current.y - ((current.y - previous.y) / incomingLength) * radius,
    };
    const outgoing = {
      x: current.x + ((next.x - current.x) / outgoingLength) * radius,
      y: current.y + ((next.y - current.y) / outgoingLength) * radius,
    };

    path += " L " + incoming.x + " " + incoming.y;
    path += " Q " + current.x + " " + current.y
      + " " + outgoing.x + " " + outgoing.y;
  }

  const last = points[points.length - 1];
  path += " L " + last.x + " " + last.y;
  return path;
}

function getExitPoint(point: Point, position: Position): Point {
  const distance = GRID_SIZE * 1.5;

  if (position === Position.Left) return { x: point.x - distance, y: point.y };
  if (position === Position.Right) return { x: point.x + distance, y: point.y };
  if (position === Position.Top) return { x: point.x, y: point.y - distance };
  return { x: point.x, y: point.y + distance };
}

function findRubberBandPath(
  sourcePoint: Point,
  targetPoint: Point,
  sourcePosition: Position,
  targetPosition: Position,
  nodes: Node[],
  sourceId: string,
  targetId: string,
): string | null {
  const startStub = getExitPoint(sourcePoint, sourcePosition);
  const endStub = getExitPoint(targetPoint, targetPosition);
  const bounds = {
    left: Math.min(startStub.x, endStub.x) - ROUTE_MARGIN,
    right: Math.max(startStub.x, endStub.x) + ROUTE_MARGIN,
    top: Math.min(startStub.y, endStub.y) - ROUTE_MARGIN,
    bottom: Math.max(startStub.y, endStub.y) + ROUTE_MARGIN,
  };
  const obstacles = getObstacles(nodes, sourceId, targetId, bounds);
  const blockedCells = new Set<string>();
  obstacles.forEach((obstacle) => {
    const firstColumn = Math.floor(obstacle.left / GRID_SIZE);
    const lastColumn = Math.ceil(obstacle.right / GRID_SIZE);
    const firstRow = Math.floor(obstacle.top / GRID_SIZE);
    const lastRow = Math.ceil(obstacle.bottom / GRID_SIZE);

    for (let column = firstColumn; column <= lastColumn; column += 1) {
      for (let row = firstRow; row <= lastRow; row += 1) {
        blockedCells.add(column + "," + row);
      }
    }
  });
  const isBlocked = (point: GridPoint) =>
    blockedCells.has(pointKey(point));

  const start = findOpenGridPoint(startStub, isBlocked);
  const goal = findOpenGridPoint(endStub, isBlocked);
  const startKey = pointKey(start);
  const goalKey = pointKey(goal);
  const queue = new MinPriorityQueue();
  const costs = new Map<string, number>([[startKey, 0]]);
  const previous = new Map<string, string>();
  const directions = new Map<string, number>();
  const steps = [
    { column: 1, row: 0 },
    { column: -1, row: 0 },
    { column: 0, row: 1 },
    { column: 0, row: -1 },
  ];

  const heuristic = (point: GridPoint) =>
    Math.abs(point.column - goal.column) + Math.abs(point.row - goal.row);

  queue.push({ key: startKey, score: heuristic(start) });
  let visited = 0;

  while (queue.size && visited < MAX_ROUTE_STEPS) {
    const current = queue.pop();
    if (!current) break;
    if (current.key === goalKey) break;
    visited += 1;

    const currentPoint = parsePointKey(current.key);
    const currentCost = costs.get(current.key) ?? Infinity;
    const previousDirection = directions.get(current.key) ?? -1;

    steps.forEach((step, direction) => {
      const nextPoint = {
        column: currentPoint.column + step.column,
        row: currentPoint.row + step.row,
      };
      const x = nextPoint.column * GRID_SIZE;
      const y = nextPoint.row * GRID_SIZE;
      if (
        isBlocked(nextPoint)
        || x < bounds.left
        || x > bounds.right
        || y < bounds.top
        || y > bounds.bottom
      ) return;

      const nextKey = pointKey(nextPoint);
      const nextCost = currentCost + 1
        + (previousDirection !== -1 && previousDirection !== direction ? 0.22 : 0);
      if (nextCost >= (costs.get(nextKey) ?? Infinity)) return;

      costs.set(nextKey, nextCost);
      previous.set(nextKey, current.key);
      directions.set(nextKey, direction);
      queue.push({ key: nextKey, score: nextCost + heuristic(nextPoint) });
    });
  }

  if (startKey !== goalKey && !previous.has(goalKey)) return null;

  const route: Point[] = [];
  let currentKey = goalKey;
  route.push({
    x: goal.column * GRID_SIZE,
    y: goal.row * GRID_SIZE,
  });

  while (currentKey !== startKey) {
    const parentKey = previous.get(currentKey);
    if (!parentKey) return null;
    currentKey = parentKey;
    const point = parsePointKey(currentKey);
    route.push({ x: point.column * GRID_SIZE, y: point.row * GRID_SIZE });
  }

  route.reverse();
  return roundedPath(simplifyPoints([
    sourcePoint,
    startStub,
    ...route,
    endStub,
    targetPoint,
  ]));
}

/** SA-WB-RUBBER-BAND-EDGE — bends around blocks without showing manual curve handles. */
export function RubberBandEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  markerStart,
  style,
  interactionWidth,
}: EdgeProps) {
  const nodes = useNodes();
  const fallback = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 18,
    offset: 28,
  })[0];

  const path = useMemo(() => (
    findRubberBandPath(
      { x: sourceX, y: sourceY },
      { x: targetX, y: targetY },
      sourcePosition,
      targetPosition,
      nodes,
      source,
      target,
    ) ?? fallback
  ), [
    fallback,
    nodes,
    source,
    sourcePosition,
    sourceX,
    sourceY,
    target,
    targetPosition,
    targetX,
    targetY,
  ]);

  return (
    <g data-component-id="SA-WB-RUBBER-BAND-EDGE" data-edge-id={id}>
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={style}
        interactionWidth={interactionWidth ?? 32}
      />
    </g>
  );
}
