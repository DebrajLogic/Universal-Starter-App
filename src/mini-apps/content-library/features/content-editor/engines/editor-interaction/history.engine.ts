// =============================================================================
// HISTORY ENGINE (Save content and restore the cursor with every undo step)
// =============================================================================
import {
  captureSelectionPoint,
  findNodeAtPath,
} from "./selection.engine";
import type {
  EditorHistorySnapshot,
} from "./editor-interaction.types";

// Capture the page and both ends of the active text selection.
export function createEditorHistorySnapshot(
  editor: HTMLElement | null,
  selection: Selection | null,
): EditorHistorySnapshot {
  if (!editor) return { html: "", anchor: null, focus: null };

  const isCodeMirrorSelection = (node: Node | null | undefined) => {
    const element = typeof Element !== "undefined" && node instanceof Element
      ? node
      : node?.parentElement;

    return Boolean(element?.closest(".cm-editor"));
  };
  const hasEditorSelection = Boolean(
    selection?.anchorNode &&
    selection.focusNode &&
    !isCodeMirrorSelection(selection.anchorNode) &&
    !isCodeMirrorSelection(selection.focusNode) &&
    editor.contains(selection.anchorNode) &&
    editor.contains(selection.focusNode),
  );

  // Save the source, not CodeMirror's temporary UI, so restored blocks mount
  // one clean editor instead of duplicating the old editor's rendered markup.
  const snapshotRoot = editor.cloneNode(true) as HTMLElement;
  snapshotRoot.querySelectorAll<HTMLElement>(
    "[data-code-editor-mount]",
  ).forEach((mount) => mount.replaceChildren());

  return {
    html: snapshotRoot.innerHTML,
    anchor: hasEditorSelection
      ? captureSelectionPoint(
          editor,
          selection!.anchorNode!,
          selection!.anchorOffset,
        )
      : null,
    focus: hasEditorSelection
      ? captureSelectionPoint(
          editor,
          selection!.focusNode!,
          selection!.focusOffset,
        )
      : null,
  };
}

// Restore the old cursor or selected words after the page HTML comes back.
export function restoreEditorHistorySelection(
  editor: HTMLElement,
  snapshot: EditorHistorySnapshot,
): Range | null {
  if (!snapshot.anchor || !snapshot.focus) return null;

  const anchorNode = findNodeAtPath(editor, snapshot.anchor.path);
  const focusNode = findNodeAtPath(editor, snapshot.focus.path);
  if (!anchorNode || !focusNode) return null;

  const safeOffset = (node: Node, offset: number) =>
    Math.min(
      offset,
      node.nodeType === Node.TEXT_NODE
        ? node.textContent?.length || 0
        : node.childNodes.length,
    );

  editor.focus();
  const selection = window.getSelection();
  if (!selection) return null;

  selection.removeAllRanges();
  const anchorOffset = safeOffset(anchorNode, snapshot.anchor.offset);
  const focusOffset = safeOffset(focusNode, snapshot.focus.offset);

  if (selection.setBaseAndExtent) {
    selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
  } else {
    const range = document.createRange();
    range.setStart(anchorNode, anchorOffset);
    range.setEnd(focusNode, focusOffset);
    selection.addRange(range);
  }

  return selection.rangeCount
    ? selection.getRangeAt(0).cloneRange()
    : null;
}
