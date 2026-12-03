// ============================================================================
// SA-WB-ENGINE-ACTIVITY-STORE
// Gives every engine one honest signal path into the activity panel.
// A short quiet window lets the glow fade after real work stops.
// ============================================================================

import { useSyncExternalStore } from "react";

export type WhiteboardEngineId =
  | "pointer"
  | "interaction"
  | "connection"
  | "object"
  | "rendering"
  | "viewport"
  | "selection"
  | "history"
  | "persistence";

export type WhiteboardEngineActivitySnapshot = Record<
  WhiteboardEngineId,
  boolean
>;

const ENGINE_QUIET_WINDOW_MS = 760;

const EMPTY_ACTIVITY: WhiteboardEngineActivitySnapshot = {
  pointer: false,
  interaction: false,
  connection: false,
  object: false,
  rendering: false,
  viewport: false,
  selection: false,
  history: false,
  persistence: false,
};

let activitySnapshot = EMPTY_ACTIVITY;
let isPublishScheduled = false;
const listeners = new Set<() => void>();
const activityTimers = new Map<
  WhiteboardEngineId,
  ReturnType<typeof setTimeout>
>();

function publishActivity(): void {
  listeners.forEach((listener) => listener());
}

// Delay notifications until the current engine call has left the render stack.
function scheduleActivityPublish(): void {
  if (isPublishScheduled) return;
  isPublishScheduled = true;

  queueMicrotask(() => {
    isPublishScheduled = false;
    publishActivity();
  });
}

/** SA-WB-ENGINE-ACTIVITY-SIGNAL — keeps a real engine lit while it is busy. */
export function reportWhiteboardEngineActivity(
  engineId: WhiteboardEngineId,
): void {
  const existingTimer = activityTimers.get(engineId);
  if (existingTimer) clearTimeout(existingTimer);

  activitySnapshot = { ...activitySnapshot, [engineId]: true };
  scheduleActivityPublish();

  const timeout = setTimeout(() => {
    activityTimers.delete(engineId);
    activitySnapshot = { ...activitySnapshot, [engineId]: false };
    scheduleActivityPublish();
  }, ENGINE_QUIET_WINDOW_MS);

  activityTimers.set(engineId, timeout);
}

function subscribeToEngineActivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getEngineActivitySnapshot(): WhiteboardEngineActivitySnapshot {
  return activitySnapshot;
}

function getServerEngineActivitySnapshot(): WhiteboardEngineActivitySnapshot {
  return EMPTY_ACTIVITY;
}

/** SA-WB-ENGINE-ACTIVITY-HOOK — lets the panel watch all nine engines at once. */
export function useWhiteboardEngineActivity(): WhiteboardEngineActivitySnapshot {
  return useSyncExternalStore(
    subscribeToEngineActivity,
    getEngineActivitySnapshot,
    getServerEngineActivitySnapshot,
  );
}
