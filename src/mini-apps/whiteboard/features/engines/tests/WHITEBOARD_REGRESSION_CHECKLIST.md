# Whiteboard regression checklist

Run this checklist after pulling the engine migration. It protects the working
board while the engine boundaries change.

## Board loading and saved data

- [ ] Open the Universal board with an empty save.
- [ ] Open the Next.js starter board.
- [ ] Reload both boards and confirm nodes and wires stay in place.
- [ ] Load a saved edge with no `wireType`; it renders as Structure.
- [ ] Upgrade an older Next.js starter save without losing custom blocks.

## Pointer and interaction

- [ ] Drag from the outside margin of a normal block to another block.
- [ ] Confirm the wire preview starts at the source bottom for Structure.
- [ ] Release near the target outside margin and confirm the wire is saved.
- [ ] Drag from inside the block, including its padding; the block moves instead.
- [ ] Drag from a Ring or Spine; neither can start a wire.
- [ ] Use the Connect tool: click a source, then a target.
- [ ] Press Escape after choosing a source; the preview and source glow clear.
- [ ] Click empty canvas after choosing a source; the unfinished connection cancels.
- [ ] Try a self-link and a duplicate link; both are rejected.

## Connection and object rules

- [ ] Connect a normal block to the root spine; the spine receives the wire.
- [ ] Connect a normal block to a Ring; the Ring receives the wire.
- [ ] Reconnect a Structure wire; its type and route remain Structure.
- [ ] Reconnect a Function or Other wire; its type remains unchanged.
- [ ] Move a connected block; its wire stays attached.
- [ ] Connect Structure blocks; the target aligns with the short drop and right run.
- [ ] Move a folder; its nested tree children move with it.
- [ ] Move a Ring; its connected group moves with it.
- [ ] Group two selected blocks; their positions remain stable inside the container.
- [ ] Delete a container; its children remain on the board.

## Rendering, viewport, history, and persistence

- [ ] Confirm Structure is yellow and orthogonal, Function is purple and curved,
  and Other is thin and neutral.
- [ ] Change the role filter; starter attachments remain visible.
- [ ] Fit board, fit selection, zoom in, and zoom out.
- [ ] Undo and redo a node move and a wire creation.
- [ ] Reload after edits; the latest board state returns.
- [ ] Confirm save status changes through saving, saved, or error.

## Current automated-test limit

The repository currently has no test script or test-runner dependency in
`package.json`. This is a manual regression checklist, not an automated test
suite. Add a test runner before converting these checks into executable tests.
