# Whiteboard behavior contract

This document records the board behavior that the engine migration must preserve.
It is the baseline for the five-stage refactor. It describes the current board,
not a promise that every interaction is already wired correctly.

## 1. Board modes and saved data

- The board has two modes: `universal` and `nextjs`.
- Each mode stores a graph made of nodes and edges.
- A normal block is a `whiteboard` node. The vertical root line is a `spine` node.
- Node kinds include root, section, note, folder, page, component, API,
  database, route, view, feature, engine, shared, container, and ring.
- Existing board snapshots and edge metadata must remain readable.
- Older edges without a saved wire type are treated as Structure wires.
- Existing Next.js starter data is upgraded through the current template-version
  migration. A refactor must not reset a person's edited board.

## 2. Block behavior

- Normal blocks can start and receive wires and can move freely.
- The root spine can receive wires but cannot start them.
- The ring spacer can receive wires but cannot start them.
- Moving a ring moves its connected blocks and their tree descendants as a group.
- Moving a Next.js folder carries its tree children.
- Releasing a Next.js block assigns its folder parent and depth.
- Deleting a container unwraps its children rather than deleting their work.
- Grouping a selection creates a real container and keeps the selected blocks'
  screen positions stable.

## 3. Wire behavior

- Structure wires are thick yellow orthogonal wires.
- Function wires are medium purple curved wires.
- Other wires are thin neutral grey curved wires.
- A new wire uses the wire type selected in the Wires palette.
- Reconnecting an existing wire keeps its saved wire type.
- Older wires without a type keep the Structure default.
- Duplicate links in either direction are rejected.
- A block cannot connect to itself.
- Starter attachments are visual scaffolding. They do not block a real wire.
- A real wire into the spine replaces that block's automatic starter attachment.
- The spine and ring are receive-only targets.
- Structure wires between normal blocks leave the source bottom, drop by the
  configured fixed distance, then run horizontally to the target left side.
- Structure connection placement aligns the target block with that route and
  moves its nested tree descendants with it.
- Spine and ring connections do not use the normal child-alignment rule.

## 4. Canvas and tool behavior

- Select mode supports normal React Flow selection and movement.
- Connect mode uses a two-click flow: choose a source, then choose a target.
- Escape cancels an unfinished Connect-mode wire.
- The Space key temporarily enables canvas panning.
- Dragging a block uses the content drag handle, not its outer wire margin.
- The canvas supports group selection, node rename, drop-to-add, reconnect,
  fit-to-board, fit-to-selection, zoom, and a tree preview.
- The toolbar exposes the active tool, save status, role filter, undo/redo,
  fit, and zoom controls.
- The palette exposes block creation and wire-type selection.
- The Next.js canvas includes depth swimlanes.

## 5. Persistence and history

- Both boards load from browser storage when the workspace starts.
- Saved Next.js data is upgraded before the workspace is considered ready.
- Board changes are saved after a short pause, rather than on every drag pixel.
- Save state is shown as saving, saved, or error.
- Undo and redo are available through the toolbar and Ctrl/Cmd+Z shortcuts.
- History is bounded to the configured recent-change limit.
- Hover and connection-preview feedback must remain transient; it must not
  create saved graph changes or history entries.

## 6. Known architecture gaps found before migration

These are implementation gaps, not intended behavior:

- `CanvasWorkspace.tsx` owns pointer decisions, connection previews, keyboard
  handling, React Flow setup, drag tracking, and canvas rendering.
- The hit-test and feedback modules exist, but the Canvas event path does not
  consistently use their outside-rim hit results for direct wire drawing.
- Native React Flow node connections are disabled. The current active path is
  the custom two-click Connect tool.
- Interaction state is split between React state, a ref, and a separate gesture
  mode ref.
- `board.store.ts` owns graph state and mixes node operations, connection
  operations, grouping, tree movement, and ring movement.
- History and browser storage are thin wrappers; lifecycle work is still in
  `WhiteboardView.tsx`.
- Rendering, object, viewport, pointer, and selection responsibilities do not
  yet have clear engine owners.
- The engine README describes a desired interaction flow more completely than
  the active Canvas event wiring currently implements it.

## 7. Five-stage engine migration

The migration is staged to keep the current board usable after every stage.
The saved node and edge shapes remain stable unless a separate data migration
is explicitly designed and tested.

### Stage 1 — Protect current behavior

- Treat this document as the acceptance checklist.
- Add tests around graph rules, wire direction, duplicates, routing, group
  movement, save/load, and legacy wire defaults.
- Capture current starter board and saved-data compatibility before extraction.
- Do not change visual layout, node sizes, swimlanes, colors, or spacing.

### Stage 2 — Pointer and Interaction engines

- Pointer Engine owns pointer IDs, coordinates, capture, movement, and cancel.
- Interaction Engine owns the active tool, gesture state, transitions, and
  cancellation.
- Canvas becomes a coordinator that passes events to those engines.
- Support both direct border-drag wire drawing and the two-click Connect tool.
- The node content area remains a drag zone; only the outside border margin
  starts a direct wire gesture.

### Stage 3 — Connection and Object engines

- Connection Engine owns connection validation, endpoint selection, anchors,
  route preparation, connect, and reconnect rules.
- Object Engine owns node creation, identity, updates, deletion, grouping, and
  movement rules.
- The Zustand board store remains the single state boundary and delegates
  operations to these engines.
- Keep graph synchronization and the existing board data format intact.

### Stage 4 — Rendering, Viewport, and Selection engines

- Rendering Engine owns node/edge presentation registration and render models.
- Viewport Engine owns pan, zoom, fit, and coordinate conversion.
- Selection Engine owns selected IDs, multi-select, selection rectangles, and
  selection actions.
- React Flow remains the rendering/input adapter where it already provides
  stable behavior; engines own whiteboard policy rather than duplicating it.

### Stage 5 — History, Persistence, and verification

- History Engine owns undo/redo, grouping, and history boundaries.
- Persistence Engine owns load, migration, save scheduling, save status, and
  recovery from invalid saved data.
- Add integration tests for the full connect/move/reconnect/save/load path.
- Update this document and the engine README when behavior or ownership changes.

## 8. Required engine layout

Use only folders that have real responsibilities. Do not add empty folders to
make every engine look alike.

```text
engines/
  pointer-engine/
    core/
    model/
    services/
    tests/
    index.ts
  interaction-engine/
    core/
    model/
    services/
    tests/
    index.ts
  rendering-engine/
    model/
    components/
    services/
    index.ts
  object-engine/
    core/
    model/
    services/
    rules/
    tests/
    index.ts
  viewport-engine/
    core/
    services/
    index.ts
  selection-engine/
    core/
    model/
    services/
    index.ts
  connection-engine/
    core/
    model/
    services/
    rules/
    tests/
    index.ts
  history-engine/
    core/
    services/
    index.ts
  persistence-engine/
    core/
    services/
    migrations/
    tests/
    index.ts
```

## 9. Completion checks

- Both board modes load without losing saved nodes or wires.
- Legacy wire records still render as Structure wires.
- Both wire creation methods work and obey the same gatekeeper rules.
- Ring and spine remain receive-only.
- Reconnect keeps wire type and valid anchors.
- Moving a block keeps its connected wire attached.
- Moving folders and rings preserves their full child groups.
- Undo/redo restores graph state without replaying hover feedback.
- Save/load restores the same board graph.
- No visual regression to the stable layout, text sizes, swimlanes, or wire
  appearance.
- All new engine exports have one-way dependencies and no circular imports.
- Mini-app imports outside its own folder continue to use `@/MainApp` only.


## 10. Engine migration status

The first implementation pass now has active owners for all nine engine areas:

- Pointer Engine owns direct border-wire pointer sessions and capture events.
- Interaction Engine owns the two-click Connect flow and Escape cancellation.
- Connection Engine owns validation, route preparation, wire creation, and reconnect.
- Object Engine owns block creation, grouping, data updates, deletion, and geometry.
- Selection Engine returns top-level selected blocks for group actions.
- Rendering Engine builds display edges without changing saved edge data.
- Viewport Engine owns fit, zoom, and screen-to-canvas helpers.
- History Engine is the public undo/redo boundary.
- Persistence Engine owns storage access and batched save timing.

The Zustand graph store remains the single saved-state boundary. The canvas
forwards pointer events and renders the result. The saved node and edge shapes
remain unchanged.

**Verification limit:** the repository has no test script or test-runner
dependency in `package.json`. This pass documents the regression checks but
does not claim automated test coverage. Run the project's TypeScript check and
the manual acceptance checks after pulling the branch.
