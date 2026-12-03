# Whiteboard engine map

This folder is split by the job each engine performs. Start here when a behavior needs work.

## Pointer interaction flow

1. `interaction-engine/hit-test/` — finds the closest block rim, root shaft, or wire target in screen pixels.
2. `interaction-engine/gesture-control/` — names the active pointer mode: idle, wire, drag, or drop.
3. `interaction-engine/visual-feedback/` — paints hover glow and the moving magnetic anchor without saving hover state.
4. `connection-engine/` — rejects self-links and duplicate wires before a graph change.
5. `drop-engine/` — snaps freeform drops to the 24px canvas grid. Next.js blocks keep their depth-lane rules.
6. `graph-sync/` — updates the Next.js root spine and starter attachments after graph edits.
7. `core-engines/graph-engine/` — owns the saved nodes and edges.
8. `state-history/` — gives graph changes undo and redo.
9. `local-storage/` — saves completed board state in this browser.

## Where to work

- Edge not lighting up? Start in `interaction-engine/hit-test/` and `interaction-engine/visual-feedback/`.
- Can't start or finish a wire? Check `connection-engine/` and the canvas gesture wiring.
- Block lands in the wrong place? Check `drop-engine/`.
- Next.js root line or starter links look wrong? Check `graph-sync/` and `node-system/`.
- Undo or saved board breaks? Check `state-history/` or `local-storage/`.

Keep hover effects out of Zustand. Only completed moves and connections should update saved graph state.

## Root spine and spacer rules

- The vertical spine is a receive-only target. Many blocks can connect into it.
- A block that gets a real spine wire replaces its automatic starter attachment.
- The spacer (ring) is also receive-only. It has target handles but no source handles.
- Dragging the spacer moves it up or down the spine and carries its connected group.
- Neither the spine nor the spacer can start a wire or fan out a connection.


## Node component system

- `node-system/components/base/WhiteboardBaseNode.tsx` — shared frame, title editing, edge ports, and drag surface.
- `node-system/components/nodes/<kind>/` — one component folder for each block type. Each type reuses the base and can add its own UI.
- `node-system/components/nodes/spine/VerticalSpineNode.tsx` — fixed vertical line with receiver-only ports.
- `node-system/components/node-registry.tsx` — maps saved node kinds to their own components without changing saved board data.
- `node-system/node-behavior.ts` — one capability contract for wire direction and movement rules. The canvas and wire gatekeeper read the same rules.

The Ring folder owns its receiver-only and vertical-movement contract in `ring.behavior.ts`. The Spine folder owns its fixed, receiver-only contract in `spine.behavior.ts`. Normal blocks inherit the shared source/target ports and free movement. Edit the base to change shared node structure; edit one node folder to change that type.


## Current nine-engine ownership

The migration keeps the saved node and edge formats stable. Each engine owns
one kind of board behavior, while the React Flow canvas acts as the UI adapter.

| Engine | Current owner | What it controls |
|---|---|---|
| Pointer | `pointer-engine/` | Pointer identity, capture session, movement, release, and cancel |
| Interaction | `interaction-engine/` | Active tool, two-click Connect state, gesture transitions, and cancellation |
| Rendering | `rendering-engine/` | Display edge types and role-based visibility |
| Object | `object-engine/` | Block titles, sizes, and absolute positions |
| Viewport | `viewport-engine/` | Fit, zoom, and screen-to-canvas conversion |
| Selection | `selection-engine/` | Top-level selected blocks, without selected descendants |
| Connection | `connection-engine/` | Wire validation, duplicate checks, and Structure route preparation |
| History | `history-engine/` | Undo, redo, and clearing history |
| Persistence | `persistence-engine/` | Browser storage access and batched save scheduling |

Use each engine's `index.ts` as its public entry. Keep private helper files
inside the engine that owns them. Do not create placeholder folders or empty
files just to make the tree look uniform.

The older `local-storage/` and `state-history/` paths remain as compatibility
locations. New workspace code should use `persistence-engine/` and
`history-engine/`.

## Wire input modes

The workspace supports both connection paths:

1. **Direct wire drawing:** in Select mode, press the outside margin of a block,
   drag to the outside margin of another block, then release. The pointer engine
   tracks the gesture. The hit-test and connection engines decide whether the
   source and target are valid.
2. **Connect tool:** choose Connect, click a source block, then click a target.
   Press Escape to cancel.

The inside of a block stays a drag and selection area. The outside edge margin
is reserved for starting or finishing a direct wire. Both input paths use the
same connection gatekeeper and saved wire format.

## Migration baseline

Read [WHITEBOARD_BEHAVIOR_CONTRACT.md](./WHITEBOARD_BEHAVIOR_CONTRACT.md)
before changing board behavior. It records the working board rules, known gaps,
five migration stages, and completion checks. Preserve those rules unless a
separate behavior change is agreed.
