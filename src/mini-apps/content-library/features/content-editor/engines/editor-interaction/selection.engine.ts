// =============================================================================
// SELECTION ENGINE (Find and restore exact cursor positions inside the editor)
// =============================================================================
import type {
  EditorSelectionPoint,
} from "./editor-interaction.types";

// Save a cursor point as a path through the editor's DOM tree.
export function captureSelectionPoint(
  root: HTMLElement,
  node: Node,
  offset: number,
): EditorSelectionPoint | null {
  const path: number[] = [];
  let current: Node | null = node;

  while (current && current !== root) {
    const parent: Node | null = current.parentNode;
    if (!parent) return null;

    path.unshift(Array.prototype.indexOf.call(parent.childNodes, current));
    current = parent;
  }

  return current === root ? { path, offset } : null;
}

// Find the same DOM node after an undo step restores the old HTML.
export function findNodeAtPath(root: HTMLElement, path: number[]): Node | null {
  return path.reduce<Node | null>(
    (current, index) => current?.childNodes[index] || null,
    root,
  );
}

// Measure a cursor position as plain-text characters inside a code sample.
export function getCodeTextOffset(
  code: HTMLElement,
  node: Node,
  offset: number,
): number | null {
  if (!code.contains(node)) return null;

  const range = document.createRange();
  range.selectNodeContents(code);
  range.setEnd(node, offset);
  return range.toString().length;
}

// Find the DOM text point that matches a saved character offset.
export function getCodeTextPoint(
  code: HTMLElement,
  targetOffset: number,
): { node: Node; offset: number } {
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  let remaining = targetOffset;
  let lastNode: Node = code;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const length = node.textContent?.length || 0;
    lastNode = node;

    if (remaining <= length) {
      return { node, offset: remaining };
    }

    remaining -= length;
  }

  return {
    node: lastNode,
    offset: lastNode === code
      ? code.childNodes.length
      : lastNode.textContent?.length || 0,
  };
}
