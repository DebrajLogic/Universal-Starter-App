"use client";

// =============================================================================
// RESOURCE BODY EDITOR (Let writers create content without fighting the tools)
// =============================================================================
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  Bold,
  ChevronDown,
  Code2,
  Download,
  FileUp,
  Heading,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Palette,
  Highlighter,
  Quote,
  Redo2,
  Undo2,
  X,
} from "lucide-react";
import {
  ACCEPTED_IMPORT_TYPES,
  COLOR_PALETTE_STORAGE_KEY,
  DEFAULT_EDITOR_MESSAGE,
  EDITOR_PLACEHOLDER,
  HIGHLIGHT_COLORS,
  MAX_BODY_LENGTH,
  TEXT_COLORS,
  buildCodeBlockHtml,
  detectCodeLanguage,
  escapeHtml,
  getReadableTextColor,
  highlightCodeHtml,
  htmlToMarkdown,
  looksLikeCode,
  looksLikeImageUrl,
  looksLikeMarkdown,
  markdownToEditorHtml,
  prepareImage,
  sanitizePastedHtml,
} from "../resource-body-editor.utils";
import type {
  ResourceBodyEditorProps,
  TextStyleProperty,
  ToolbarMenu,
  ToolbarPosition,
} from "../resource-body-editor.types";

type EditorSelectionPoint = {
  path: number[];
  offset: number;
};

type EditorHistorySnapshot = {
  html: string;
  anchor: EditorSelectionPoint | null;
  focus: EditorSelectionPoint | null;
};

// Large samples stay plain while shorter samples get syntax colors after insertion.
const MAX_CODE_BLOCK_HIGHLIGHT_LENGTH = 12000;

// =============================================================================
// EDITOR UI (Keep writing, formatting, and importing on one page)
// =============================================================================

export function ResourceBodyEditor({
  value,
  onChange,
}: ResourceBodyEditorProps) {
  // Keep the editable page mounted so the cursor never jumps while typing.
  const editorRef = useRef<HTMLDivElement>(null);

  // Keep the floating tools beside the exact text the writer is changing.
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [toolbarPosition, setToolbarPosition] = useState<ToolbarPosition>({
    top: 0,
    left: 8,
  });
  const [isToolbarVisible, setIsToolbarVisible] = useState(false);
  const [activeMenu, setActiveMenu] = useState<ToolbarMenu>(null);
  const [menuTop, setMenuTop] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [customTextColors, setCustomTextColors] = useState<string[]>([]);
  const [customHighlightColors, setCustomHighlightColors] = useState<string[]>([]);
  const [paletteLoaded, setPaletteLoaded] = useState(false);
  const [menuLeft, setMenuLeft] = useState(0);
  const menuAnchorRef = useRef<HTMLElement | null>(null);

  // Keep personal colors beside the original palette between writing sessions.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COLOR_PALETTE_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) as {
        text?: unknown;
        highlight?: unknown;
      } : {};

      setCustomTextColors(
        Array.isArray(parsed.text)
          ? parsed.text.filter((color): color is string =>
              typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color),
            )
          : [],
      );
      setCustomHighlightColors(
        Array.isArray(parsed.highlight)
          ? parsed.highlight.filter((color): color is string =>
              typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color),
            )
          : [],
      );
    } catch {
      window.localStorage.removeItem(COLOR_PALETTE_STORAGE_KEY);
    }

    setPaletteLoaded(true);
  }, []);

  // Save chosen colors so the quick palettes remember them next time.
  useEffect(() => {
    if (!paletteLoaded) return;

    window.localStorage.setItem(
      COLOR_PALETTE_STORAGE_KEY,
      JSON.stringify({
        text: customTextColors,
        highlight: customHighlightColors,
      }),
    );
  }, [customTextColors, customHighlightColors, paletteLoaded]);

  // Remember the last value so normal typing does not reset the page.
  const lastValueRef = useRef(value);

  // Keep the last cursor spot when a writer opens the image or file picker.
  const savedRangeRef = useRef<Range | null>(null);
  const codeHighlightFrameRef = useRef<number | null>(null);
  const lastEditorInputAtRef = useRef(0);

  // Keep a private undo trail so keyboard shortcuts never trigger browser actions.
  const undoHistoryRef = useRef<EditorHistorySnapshot[]>([]);
  const redoHistoryRef = useRef<EditorHistorySnapshot[]>([]);
  const lastHistoryInputAtRef = useRef(0);

  // Track an image while the writer moves it to another place.
  const draggedImageRef = useRef<HTMLElement | null>(null);

  // Track touch and mouse resizing so image sizes stay saved in the article.
  const imageResizeRef = useRef<{
    figure: HTMLElement;
    pointerId: number;
    startX: number;
    startWidth: number;
    parentWidth: number;
  } | null>(null);

  // Load the first draft before React starts syncing later edits.
  const hasInitializedRef = useRef(false);

  // Let writers import files without leaving the writing page.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Keep quiet feedback beside the writing tools.
  const [message, setMessage] = useState("");

  // Load saved content once, then replace only for an outside change.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (!hasInitializedRef.current || value !== lastValueRef.current) {
      editor.innerHTML = markdownToEditorHtml(value);
      lastValueRef.current = value;
      hasInitializedRef.current = true;

      // Start a fresh undo trail only when saved content enters from outside.
      undoHistoryRef.current = [captureHistorySnapshot()];
      redoHistoryRef.current = [];
    }
  }, [value]);

  // Remember the cursor so toolbar actions keep the right insertion point.
  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();

    if (!editor || !selection?.rangeCount) return;

    const range = selection.getRangeAt(0);

    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();

      // Keep the last saved step's cursor current before the next edit begins.
      const history = undoHistoryRef.current;
      const lastSnapshot = history[history.length - 1];

      if (lastSnapshot?.html === editor.innerHTML) {
        const selectionSnapshot = captureHistorySnapshot();
        history[history.length - 1] = {
          ...lastSnapshot,
          anchor: selectionSnapshot.anchor,
          focus: selectionSnapshot.focus,
        };
      }
    }
  }

  // Anchor the toolbar to the active end of a selection, even across long text.
  function updateToolbarPosition() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    let range: Range | null = null;

    if (
      selection?.focusNode &&
      editor?.contains(selection.focusNode)
    ) {
      range = document.createRange();
      range.setStart(selection.focusNode, selection.focusOffset);
      range.collapse(true);
    } else {
      const savedRange = savedRangeRef.current;
      if (
        savedRange &&
        editor?.contains(savedRange.commonAncestorContainer)
      ) {
        range = savedRange.cloneRange();
        range.collapse(false);
      }
    }

    if (!editor || !range) {
      setIsToolbarVisible(false);
      return;
    }

    let anchor = range.getBoundingClientRect();
    if (!anchor.height && !anchor.width) {
      const parent = range.startContainer instanceof Element
        ? range.startContainer
        : range.startContainer.parentElement;
      anchor = parent?.getBoundingClientRect() || editor.getBoundingClientRect();
    }

    const width = toolbarRef.current?.offsetWidth ||
      Math.min(680, window.innerWidth - 16);
    const height = toolbarRef.current?.offsetHeight || 52;
    const left = Math.max(
      8,
      Math.min(
        window.innerWidth - width - 8,
        anchor.left - width / 2,
      ),
    );
    const top = anchor.top - height - 10 >= 8
      ? anchor.top - height - 10
      : Math.min(
          window.innerHeight - height - 8,
          anchor.bottom + 10,
        );

    setToolbarPosition((current) =>
      Math.abs(current.top - top) > 1 || Math.abs(current.left - left) > 1
        ? { top, left }
        : current,
    );
    setIsToolbarVisible(true);
  }

  // Measure the real submenu so it stays beside its trigger on every screen.
  function updateToolbarMenuPosition() {
    const anchor = menuAnchorRef.current;
    if (!anchor) return;

    const anchorBounds = anchor.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth || 240;
    const menuHeight = menuRef.current?.offsetHeight || 220;
    const left = Math.max(
      8,
      Math.min(
        window.innerWidth - menuWidth - 8,
        anchorBounds.left + anchorBounds.width / 2 - menuWidth / 2,
      ),
    );
    const belowTop = anchorBounds.bottom + 6;
    const top = belowTop + menuHeight <= window.innerHeight - 8
      ? belowTop
      : Math.max(8, anchorBounds.top - menuHeight - 6);

    setMenuLeft(left);
    setMenuTop(top);
  }

  // Restore the saved text range after a toolbar button takes focus.
  function restoreSavedSelection() {
    const editor = editorRef.current;
    const range = savedRangeRef.current;

    if (!editor || !range || !editor.contains(range.commonAncestorContainer)) {
      editor?.focus();
      return;
    }

    editor.focus();

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }

  // Remember the exact DOM point, not just the text, under the cursor.
  function captureSelectionPoint(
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

  // Save the content and both ends of a selection as one undo step.
  function captureHistorySnapshot(): EditorHistorySnapshot {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor) return { html: "", anchor: null, focus: null };

    const hasEditorSelection = Boolean(
      selection?.anchorNode &&
      selection.focusNode &&
      editor.contains(selection.anchorNode) &&
      editor.contains(selection.focusNode),
    );

    return {
      html: editor.innerHTML,
      anchor: hasEditorSelection
        ? captureSelectionPoint(editor, selection!.anchorNode!, selection!.anchorOffset)
        : null,
      focus: hasEditorSelection
        ? captureSelectionPoint(editor, selection!.focusNode!, selection!.focusOffset)
        : null,
    };
  }

  // Find the saved cursor node after the editor restores its previous HTML.
  function findNodeAtPath(root: HTMLElement, path: number[]): Node | null {
    return path.reduce<Node | null>(
      (current, index) => current?.childNodes[index] || null,
      root,
    );
  }

  // Restore the saved cursor or highlighted range after Undo and Redo.
  function restoreHistorySelection(snapshot: EditorHistorySnapshot) {
    const editor = editorRef.current;
    if (!editor || !snapshot.anchor || !snapshot.focus) {
      savedRangeRef.current = null;
      return;
    }

    const anchorNode = findNodeAtPath(editor, snapshot.anchor.path);
    const focusNode = findNodeAtPath(editor, snapshot.focus.path);
    if (!anchorNode || !focusNode) {
      savedRangeRef.current = null;
      return;
    }

    const safeOffset = (node: Node, offset: number) =>
      Math.min(
        offset,
        node.nodeType === Node.TEXT_NODE
          ? node.textContent?.length || 0
          : node.childNodes.length,
      );

    editor.focus();
    const selection = window.getSelection();
    if (!selection) return;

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

    savedRangeRef.current = selection.rangeCount
      ? selection.getRangeAt(0).cloneRange()
      : null;
  }

  // Save the current page as Markdown after each meaningful edit.
  function syncValue(shouldRecordHistory = true) {
    const editor = editorRef.current;
    if (!editor) return;

    // Save each image at its real displayed width, not its old inline width.
    editor.querySelectorAll<HTMLElement>(
      'figure[data-image-block="true"]',
    ).forEach((figure) => {
      const parentWidth = figure.parentElement?.getBoundingClientRect().width || 0;
      const displayedWidth = figure.getBoundingClientRect().width;

      if (parentWidth > 0 && displayedWidth > 0) {
        const width = Math.min(
          100,
          Math.max(20, Math.round((displayedWidth / parentWidth) * 100)),
        );
        figure.style.width = width + "%";
      }
    });

    const nextValue = htmlToMarkdown(editor.innerHTML);
    if (nextValue.length > MAX_BODY_LENGTH) {
      setMessage("This resource is too large. Remove a large image or file.");
      return;
    }

    // Save the final content and cursor together so Undo returns to this spot.
    if (shouldRecordHistory) {
      const snapshot = captureHistorySnapshot();
      const history = undoHistoryRef.current;

      if (history[history.length - 1]?.html !== snapshot.html) {
        const now = Date.now();
        const isSameTypingBurst =
          history.length > 1 && now - lastHistoryInputAtRef.current < 750;

        undoHistoryRef.current = isSameTypingBurst
          ? [...history.slice(0, -1), snapshot]
          : [...history, snapshot].slice(-150);

        redoHistoryRef.current = [];
        lastHistoryInputAtRef.current = now;
      }
    }

    lastValueRef.current = nextValue;
    onChange(nextValue);
  }

  // Insert a block at the cursor without opening another form.
  function insertHtmlAtCursor(html: string) {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();

    const selection = window.getSelection();
    let range = selection?.rangeCount ? selection.getRangeAt(0) : null;

    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = savedRangeRef.current;
    }

    if (!range || !editor.contains(range.commonAncestorContainer)) {
      editor.insertAdjacentHTML("beforeend", html);
      syncValue();
      return;
    }

    rememberSelection();
    range.deleteContents();
    const fragment = range.createContextualFragment(html);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);

    if (lastNode) {
      range.setStartAfter(lastNode);
      range.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(range);
      savedRangeRef.current = range.cloneRange();
    }

    syncValue();
  }

  // Compress and insert an image without opening a separate editing form.
  async function addDroppedImage(file: File) {
    try {
      const source = await prepareImage(file);
      const alt = file.name.replace(/\.[^.]+$/, "");

      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(source) + '" alt="' +
          escapeHtml(alt) + '" />' +
          '<figcaption contenteditable="true">' +
          escapeHtml(alt) +
          "</figcaption></figure>",
      );
      setMessage(file.name + " added to the page.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be added.",
      );
    }
  }

  // Restore the saved page and put the cursor back in its old position.
  function restoreHistorySnapshot(snapshot: EditorHistorySnapshot) {
    const editor = editorRef.current;
    if (!editor) return;

    editor.innerHTML = snapshot.html;
    syncValue(false);
    restoreHistorySelection(snapshot);
  }

  // Undo the last edit inside the writing page, not in the browser.
  function undoEditor() {
    const history = undoHistoryRef.current;
    if (history.length <= 1) return;

    const current = history.pop();
    if (current) redoHistoryRef.current.push(current);

    const previous = history[history.length - 1];
    lastHistoryInputAtRef.current = 0;
    if (previous) restoreHistorySnapshot(previous);
  }

  // Redo the last step the writer chose to undo.
  function redoEditor() {
    const next = redoHistoryRef.current.pop();
    if (!next) return;

    undoHistoryRef.current.push(next);
    lastHistoryInputAtRef.current = 0;
    restoreHistorySnapshot(next);
  }

  // Apply a familiar writing action without losing the selected words.
  function runCommand(command: string, commandValue?: string) {
    restoreSavedSelection();
    rememberSelection();
    document.execCommand(command, false, commandValue);
    rememberSelection();
    syncValue();
    setActiveMenu(null);
    updateToolbarPosition();
  }

  // Wrap the selected DOM, not plain text, so bold, links and colors survive.
  function wrapSelectionInCode(wrapper: HTMLElement) {
    const editor = editorRef.current;
    const range = savedRangeRef.current;

    if (!editor || !range || range.collapsed ||
        !editor.contains(range.commonAncestorContainer)) return false;

    rememberSelection();
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(wrapper);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(nextRange);
    savedRangeRef.current = nextRange.cloneRange();
    syncValue();
    return true;
  }

  // Keep selected formatting when turning words into inline code.
  function applyInlineCode() {
    restoreSavedSelection();
    const selectedText = savedRangeRef.current?.toString() || "";

    if (!selectedText) {
      insertHtmlAtCursor("<code></code>");
    } else {
      wrapSelectionInCode(document.createElement("code"));
    }

    setActiveMenu(null);
    updateToolbarPosition();
  }

  // Turn selected text into a code block without flattening its formatting.
  function applyCodeBlock() {
    restoreSavedSelection();

    const editor = editorRef.current;
    const range = savedRangeRef.current;
    if (!editor || !range) return;

    if (range.collapsed) {
      insertHtmlAtCursor(buildCodeBlockHtml("", "text"));
      setActiveMenu(null);
      updateToolbarPosition();
      return;
    }

    rememberSelection();
    const selectedContent = document.createElement("div");
    selectedContent.appendChild(range.extractContents());

    // Keep paragraph breaks while moving selected rich text into the code area.
    selectedContent.querySelectorAll(
      "p, div, h1, h2, h3, li, ul, ol, blockquote",
    ).forEach((block) => {
      if (block.nextSibling) {
        block.parentNode?.insertBefore(document.createElement("br"), block.nextSibling);
      }
      block.replaceWith(...Array.from(block.childNodes));
    });

    const selectedText = (
      selectedContent.innerText || selectedContent.textContent || ""
    ).replace(/\n+$/, "");
    const hasRichFormatting = Boolean(
      selectedContent.querySelector("strong, b, em, i, u, a, span[style]"),
    );
    const language = detectCodeLanguage(selectedText);

    // Insert plain code first so a large syntax pass cannot hold up the writing flow.
    const blockHtml = buildCodeBlockHtml(
      selectedText,
      language,
      hasRichFormatting ? selectedContent.innerHTML : escapeHtml(selectedText),
    );
    const wrapper = document.createElement("div");
    wrapper.innerHTML = blockHtml;
    const codeBlock = wrapper.firstElementChild;
    if (!codeBlock) return;

    range.insertNode(codeBlock);

    // Put the caret inside the new code, not after the block where the old selection lived.
    const codeElement = codeBlock.querySelector("code") || codeBlock;
    const nextRange = document.createRange();
    nextRange.selectNodeContents(codeElement);
    nextRange.collapse(false);

    editor.focus();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(nextRange);
    savedRangeRef.current = nextRange.cloneRange();

    syncValue();
    setActiveMenu(null);
    setIsToolbarVisible(false);

    // Color short plain samples after the block is already in place and the selection is gone.
    if (
      !hasRichFormatting &&
      language !== "text" &&
      selectedText.length <= MAX_CODE_BLOCK_HIGHLIGHT_LENGTH
    ) {
      window.requestAnimationFrame(() => {
        if (!editor.isConnected || !editor.contains(codeBlock)) return;

        const code = codeBlock.querySelector("code");
        if (!code) return;

        code.innerHTML = highlightCodeHtml(code.textContent || "", language);

        const caret = document.createRange();
        caret.selectNodeContents(code);
        caret.collapse(false);
        const currentSelection = window.getSelection();
        currentSelection?.removeAllRanges();
        currentSelection?.addRange(caret);
        savedRangeRef.current = caret.cloneRange();
        syncValue(false);
      });
    }
  }

  // Restore normal text while keeping the words and any original rich styling.
  function removeCodeFormatting() {
    restoreSavedSelection();
    rememberSelection();

    const range = savedRangeRef.current;
    const node = range?.startContainer;
    const element = node instanceof Element ? node : node?.parentElement;
    const codeBlock = element?.closest("pre");
    const inlineCode = element?.closest("code");

    if (codeBlock) {
      const code = codeBlock.querySelector("code");
      const paragraph = document.createElement("p");

      if (code) {
        code.querySelectorAll<HTMLElement>(
          'span[class^="code-token-"], span[class^="hljs-"]',
        ).forEach(
          (token) => token.replaceWith(...Array.from(token.childNodes)),
        );
        paragraph.append(...Array.from(code.childNodes));
      } else {
        paragraph.textContent = codeBlock.textContent || "";
      }

      codeBlock.replaceWith(paragraph);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(paragraph);
      nextRange.collapse(false);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
      syncValue();
    } else if (inlineCode) {
      const parent = inlineCode.parentNode;
      if (!parent) return;

      inlineCode.replaceWith(...Array.from(inlineCode.childNodes));
      const nextRange = document.createRange();
      nextRange.selectNodeContents(parent);
      nextRange.collapse(false);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
      syncValue();
    } else {
      setMessage("Place the cursor inside code to remove its formatting.");
      return;
    }

    setActiveMenu(null);
    updateToolbarPosition();
  }

  // Measure a cursor position as plain-text characters inside its code sample.
  function getCodeTextOffset(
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
  function getCodeTextPoint(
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

  // Repaint code tokens without leaving the cursor at the start of the sample.
  function refreshOneCodeBlock(block: HTMLPreElement, autoDetect = false) {
    const code = block.querySelector("code");
    if (!code) return;

    if (code.querySelector("strong, b, em, i, u, a, span[style]")) return;

    const source = code.textContent || "";
    if (source.length > MAX_CODE_BLOCK_HIGHLIGHT_LENGTH) return;

    let language = block.dataset.language || "text";

    if (autoDetect && language === "text") {
      const detected = detectCodeLanguage(source);
      if (detected !== "text") {
        language = detected;
        block.dataset.language = detected;
        const picker = block.querySelector<HTMLSelectElement>(
          "select[data-code-language]",
        );
        if (picker) picker.value = detected;
      }
    }

    code.className = "language-" + language;
    code.innerHTML = highlightCodeHtml(source, language);
  }

  // Repaint the active sample after typing and restore its cursor by text offset.
  function handleEditorInput() {
    // Typing is a quiet mode: keep the writing surface clear of floating tools.
    lastEditorInputAtRef.current = Date.now();
    setIsToolbarVisible(false);
    setActiveMenu(null);
    menuAnchorRef.current = null;

    syncValue();

    const editor = editorRef.current;
    const selection = window.getSelection();
    const focusNode = selection?.focusNode;
    const focusElement = focusNode instanceof Element
      ? focusNode
      : focusNode?.parentElement;
    const block = focusElement?.closest<HTMLPreElement>("pre");
    const code = block?.querySelector("code");

    if (!editor || !block || !code) return;

    const anchorOffset = selection?.anchorNode
      ? getCodeTextOffset(
          code,
          selection.anchorNode,
          selection.anchorOffset,
        )
      : null;
    const focusOffset = focusNode
      ? getCodeTextOffset(code, focusNode, selection!.focusOffset)
      : null;

    if (codeHighlightFrameRef.current !== null) {
      window.cancelAnimationFrame(codeHighlightFrameRef.current);
    }

    codeHighlightFrameRef.current = window.requestAnimationFrame(() => {
      codeHighlightFrameRef.current = null;
      if (!editor.isConnected || !editor.contains(block)) return;

      refreshOneCodeBlock(block, true);

      if (anchorOffset !== null && focusOffset !== null) {
        const anchorPoint = getCodeTextPoint(code, anchorOffset);
        const focusPoint = getCodeTextPoint(code, focusOffset);
        const currentSelection = window.getSelection();

        currentSelection?.removeAllRanges();
        if (currentSelection?.setBaseAndExtent) {
          currentSelection.setBaseAndExtent(
            anchorPoint.node,
            anchorPoint.offset,
            focusPoint.node,
            focusPoint.offset,
          );
        } else {
          const caret = document.createRange();
          caret.setStart(focusPoint.node, focusPoint.offset);
          caret.collapse(true);
          currentSelection?.addRange(caret);
        }

        savedRangeRef.current = currentSelection?.rangeCount
          ? currentSelection.getRangeAt(0).cloneRange()
          : null;
      }

      syncValue(false);
    });
  }

  // Let writers correct the detected language without editing the source.
  function handleCodeLanguageChange(event: ChangeEvent<HTMLDivElement>) {
    const target = event.target;
    if (
      !(target instanceof HTMLSelectElement) ||
      !target.hasAttribute("data-code-language")
    ) return;

    const block = target.closest("pre");
    const code = block?.querySelector("code");
    if (!block || !code) return;

    const language = target.value;
    block.dataset.language = language;
    code.className = "language-" + language;
    refreshOneCodeBlock(block, false);
    syncValue();
  }

  // Refresh every code sample when the writer leaves the writing canvas.
  function refreshCodeBlockHighlighting() {
    const editor = editorRef.current;
    if (!editor) return;

    editor.querySelectorAll<HTMLPreElement>("pre").forEach((block) => {
      refreshOneCodeBlock(block, true);
    });
    syncValue(false);
  }

  // Open a styled link form instead of the browser's plain URL prompt.
  function addLink() {
    setLinkText(savedRangeRef.current?.toString() || "");
    setLinkUrl("");
    setLinkDialogOpen(true);
  }

  // Apply the link to selected words or insert its label at the saved cursor.
  function saveLink() {
    const url = linkUrl.trim();

    if (!/^https?:\/\//i.test(url)) {
      setMessage("Use a link that starts with http:// or https://.");
      return;
    }

    restoreSavedSelection();

    if (savedRangeRef.current && !savedRangeRef.current.collapsed) {
      runCommand("createLink", url);
    } else {
      const label = linkText.trim() || url;
      insertHtmlAtCursor(
        '<a href="' + escapeHtml(url) + '">' + escapeHtml(label) + "</a>",
      );
      setActiveMenu(null);
    }

    setLinkDialogOpen(false);
  }

  // Open a submenu from the option under the pointer or finger.
  function openToolbarMenu(
    menu: Exclude<ToolbarMenu, null>,
    anchor: HTMLElement,
  ) {
    menuAnchorRef.current = anchor;
    setActiveMenu(menu);
    window.requestAnimationFrame(updateToolbarMenuPosition);
  }

  // Keep click support for touchscreens and keyboard users.
  function toggleToolbarMenu(
    menu: Exclude<ToolbarMenu, null>,
    anchor: HTMLElement,
  ) {
    if (activeMenu === menu && menuAnchorRef.current === anchor) {
      return;
    }

    openToolbarMenu(menu, anchor);
  }

  // Apply color only to selected words and keep their existing formatting.
  function applyTextStyle(property: TextStyleProperty, color: string) {
    restoreSavedSelection();
    rememberSelection();

    const editor = editorRef.current;
    const range = savedRangeRef.current;

    if (!editor || !range || range.collapsed) {
      setMessage("Select the text you want to format first.");
      return;
    }

    if (!editor.contains(range.commonAncestorContainer)) return;

    const styledText = document.createElement("span");
    styledText.style[property] = color;

    // Pick the stronger black-or-white contrast so every highlight stays readable.
    if (property === "backgroundColor") {
      styledText.style.color = getReadableTextColor(color);
    }

    // Remove older formatting that could hide the new readable color.
    const selectedContent = range.extractContents();
    const clearOldStyle = (node: Node) => {
      const cssProperty =
        property === "backgroundColor" ? "background-color" : property;

      if (node instanceof HTMLElement) {
        node.style.removeProperty(cssProperty);
        if (property === "backgroundColor") node.style.removeProperty("color");
      }

      // extractContents returns a DocumentFragment, not an HTMLElement.
      if (node instanceof DocumentFragment || node instanceof HTMLElement) {
        node.querySelectorAll<HTMLElement>("[style]").forEach((child) => {
          child.style.removeProperty(cssProperty);
          if (property === "backgroundColor") {
            child.style.removeProperty("color");
          }
        });
      }
    };
    clearOldStyle(selectedContent as unknown as Node);
    styledText.appendChild(selectedContent);
    range.insertNode(styledText);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(styledText);

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(nextRange);

    savedRangeRef.current = nextRange.cloneRange();
    syncValue();
    setActiveMenu(null);
    menuAnchorRef.current = null;
    updateToolbarPosition();
  }

  // Add a custom color to the quick palette without removing the defaults.
  function rememberCustomColor(property: TextStyleProperty, color: string) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;

    if (property === "color") {
      setCustomTextColors((current) =>
        current.includes(color.toUpperCase())
          ? current
          : [...current, color.toUpperCase()],
      );
    } else {
      setCustomHighlightColors((current) =>
        current.includes(color.toUpperCase())
          ? current
          : [...current, color.toUpperCase()],
      );
    }

    applyTextStyle(property, color);
  }

  // Turn a direct image link or Markdown paste into real content blocks.
  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const clipboard = event.clipboardData;
    const html = clipboard.getData("text/html");
    const plainText = clipboard.getData("text/plain").trim();
    const pastedImage = Array.from(clipboard.items).find((item) =>
      item.type.startsWith("image/"),
    )?.getAsFile();

    if (pastedImage) {
      event.preventDefault();
      void addDroppedImage(pastedImage);
      return;
    }

    if (looksLikeImageUrl(plainText) && !/<img\b/i.test(html)) {
      event.preventDefault();
      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(plainText) + '" alt="" />' +
          "<figcaption contenteditable=\"true\"></figcaption></figure>",
      );
      return;
    }

    const clipboardHasCodeBlock = /<pre\b|<code\b/i.test(html);

    if (!clipboardHasCodeBlock && looksLikeMarkdown(plainText)) {
      event.preventDefault();
      insertHtmlAtCursor(markdownToEditorHtml(plainText));
      return;
    }

    if (!clipboardHasCodeBlock && looksLikeCode(plainText)) {
      event.preventDefault();
      const fence = String.fromCharCode(96).repeat(3);
      insertHtmlAtCursor(
        markdownToEditorHtml(fence + "\n" + plainText + "\n" + fence),
      );
      return;
    }

    // Keep rich text and code formatting, but remove unsafe pasted HTML.
    if (html) {
      event.preventDefault();
      const safeHtml = sanitizePastedHtml(html);

      if (safeHtml) {
        insertHtmlAtCursor(safeHtml);
      } else if (plainText) {
        insertHtmlAtCursor(markdownToEditorHtml(plainText));
      }

      return;
    }

    // Let the browser preserve plain text when no rich HTML is available.
    window.setTimeout(syncValue, 0);
  }

  // Put the cursor where an image is dropped before preparing the file.
  function placeCursorAtDropPoint(x: number, y: number) {
    const browserDocument = document as Document & {
      caretRangeFromPoint?: (left: number, top: number) => Range | null;
    };
    const range = browserDocument.caretRangeFromPoint?.(x, y);
    const editor = editorRef.current;

    if (!range || !editor?.contains(range.commonAncestorContainer)) return;

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRangeRef.current = range.cloneRange();
  }

  // Find the top-level writing block under the pointer.
  function getTopLevelEditorBlock(target: HTMLElement): HTMLElement | null {
    const editor = editorRef.current;
    if (!editor || !editor.contains(target)) return null;

    let block = target;

    while (block.parentElement && block.parentElement !== editor) {
      block = block.parentElement;
    }

    return block.parentElement === editor ? block : null;
  }

  // Start resizing from the visible corner handle on mouse or touch screens.
  function handleImageResizeStart(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    const figure = target.closest<HTMLElement>(
      'figure[data-image-block="true"]',
    );
    const editor = editorRef.current;

    if (!figure || !editor?.contains(figure)) return;

    const bounds = figure.getBoundingClientRect();
    const isResizeCorner =
      event.clientX >= bounds.right - 28 &&
      event.clientY >= bounds.bottom - 28;

    if (!isResizeCorner) return;

    const parentWidth =
      figure.parentElement?.getBoundingClientRect().width || 0;
    if (!parentWidth) return;

    event.preventDefault();
    event.stopPropagation();
    figure.draggable = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    imageResizeRef.current = {
      figure,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: bounds.width,
      parentWidth,
    };
  }

  // Match the image width to the pointer while the writer drags the handle.
  function handleImageResizeMove(event: ReactPointerEvent<HTMLDivElement>) {
    const resize = imageResizeRef.current;

    if (!resize || resize.pointerId !== event.pointerId) return;

    event.preventDefault();

    const nextWidth = Math.min(
      100,
      Math.max(
        20,
        ((resize.startWidth + event.clientX - resize.startX) /
          resize.parentWidth) *
          100,
      ),
    );

    resize.figure.style.width = Math.round(nextWidth) + "%";
  }

  // Save the new image width as soon as the writer releases the handle.
  function handleImageResizeEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const resize = imageResizeRef.current;

    if (!resize || resize.pointerId !== event.pointerId) return;

    resize.figure.draggable = true;
    imageResizeRef.current = null;
    syncValue();
  }

  // Start moving an image block without changing its saved content.
  function handleDragStart(event: DragEvent<HTMLDivElement>) {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    const imageBlock = target.closest<HTMLElement>(
      'figure[data-image-block="true"]',
    );

    if (!imageBlock || !editorRef.current?.contains(imageBlock)) return;

    draggedImageRef.current = imageBlock;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-index-image-block", "move");
  }

  // Clear the move marker when the writer releases an image.
  function handleDragEnd() {
    draggedImageRef.current = null;
  }

  // Handle image moves, image files, and image links dropped into the page.
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    const editor = editorRef.current;
    const draggedImage = draggedImageRef.current;
    const isImageMove =
      Boolean(draggedImage) ||
      event.dataTransfer.types.includes("application/x-index-image-block");

    if (isImageMove) {
      event.preventDefault();

      if (!editor || !draggedImage) return;

      const pointerTarget = document.elementFromPoint(
        event.clientX,
        event.clientY,
      );
      const targetBlock =
        pointerTarget instanceof HTMLElement
          ? getTopLevelEditorBlock(pointerTarget)
          : null;

      if (!targetBlock) {
        editor.appendChild(draggedImage);
      } else if (targetBlock !== draggedImage) {
        const bounds = targetBlock.getBoundingClientRect();
        const placeBefore = event.clientY < bounds.top + bounds.height / 2;

        editor.insertBefore(
          draggedImage,
          placeBefore ? targetBlock : targetBlock.nextSibling,
        );
      }

      draggedImageRef.current = null;
      syncValue();
      return;
    }

    placeCursorAtDropPoint(event.clientX, event.clientY);

    const file = Array.from(event.dataTransfer.files).find((item) =>
      item.type.startsWith("image/"),
    );

    if (event.dataTransfer.files.length > 0) {
      event.preventDefault();

      if (file) {
        void addDroppedImage(file);
      } else {
        setMessage("This file type cannot be dropped into the writing page.");
      }

      return;
    }

    const droppedText = event.dataTransfer.getData("text/plain").trim();

    if (looksLikeImageUrl(droppedText)) {
      event.preventDefault();
      insertHtmlAtCursor(
        '<figure draggable="true" data-image-block="true" style="width:100%">' +
          '<img src="' + escapeHtml(droppedText) + '" alt="" />' +
          "<figcaption contenteditable=\"true\"></figcaption></figure>",
      );
    }
  }

  // Import Markdown, text, HTML, and common code files into the page.
  async function importFile(file?: File) {
    // Skip empty picks before trying to read a file.
    if (!file) return;

    // Stop oversized imports before they fill the writing page.
    if (file.size > MAX_BODY_LENGTH) {
      setMessage("This file is too large. Try a smaller file.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    const codeExtensions = [
      "js", "jsx", "mjs", "cjs", "ts", "tsx", "py", "css", "xml",
      "sql", "sh", "yaml", "yml", "java", "go", "rs", "php",
      "rb", "swift", "kt", "c", "cpp", "h", "cs", "vue", "svelte",
      "toml", "ini", "graphql",
    ];

    if (extension === "pdf" || extension === "docx") {
      setMessage(
        "For PDF or Word files, copy the content and paste it here. " +
          "The editor keeps the copied formatting.",
      );
      return;
    }

    try {
      const text = await file.text();
      let imported = text;

      if (extension === "csv" || extension === "tsv") {
        const separator = extension === "tsv" ? "\t" : ",";
        const rows = text.trim().split(/\r?\n/).map((row) =>
          row.split(separator).map((cell) => cell.trim().replace(/^"|"$/g, "")),
        );
        imported = rows.length
          ? [
              "| " + rows[0].join(" | ") + " |",
              "| " + rows[0].map(() => "---").join(" | ") + " |",
              ...rows.slice(1).map((row) => "| " + row.join(" | ") + " |"),
            ].join("\n")
          : "";
      } else if (extension === "html" || extension === "htm") {
        const parsed = new DOMParser().parseFromString(text, "text/html");
        imported = htmlToMarkdown(parsed.body.innerHTML);
      } else if (extension === "json") {
        try {
          imported = "```json\n" +
            JSON.stringify(JSON.parse(text), null, 2) +
            "\n```";
        } catch {
          imported = "```json\n" + text + "\n```";
        }
      } else if (codeExtensions.includes(extension)) {
        const language = ["js", "jsx", "mjs", "cjs"].includes(extension)
          ? "javascript"
          : ["ts", "tsx"].includes(extension)
            ? "typescript"
            : extension;
        imported = "```" + language + "\n" + text + "\n```";
      }

      // Keep imported content within the same limit as a typed resource.
      if (imported.length > MAX_BODY_LENGTH) {
        setMessage("This file is too large. Try a smaller file.");
        return;
      }

      insertHtmlAtCursor(markdownToEditorHtml(imported));
      setMessage(file.name + " added to the page.");
    } catch {
      setMessage("This file could not be opened as text.");
    }
  }

  // Download a Markdown copy without changing the saved resource.
  function exportMarkdown() {
    const blob = new Blob([value], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "index-resource.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  // Keep undo and redo inside the editor instead of letting the browser take over.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const isUndoKey = (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === "z";
    const isRedoKey = (event.metaKey || event.ctrlKey) &&
      (event.key.toLowerCase() === "y" ||
        (event.key.toLowerCase() === "z" && event.shiftKey));

    if (isUndoKey || isRedoKey) {
      event.preventDefault();
      event.stopPropagation();

      if (isRedoKey) {
        redoEditor();
      } else {
        undoEditor();
      }

      return;
    }

    if (event.key === "/" && !window.getSelection()?.toString()) {
      window.requestAnimationFrame(() => {
        updateToolbarPosition();
        setActiveMenu("more");
      });
    }

    if (event.key === "Escape") {
      setActiveMenu(null);
      setIsToolbarVisible(false);
    }
  }

  // Keep the floating toolbar in view while the page or window moves.
  useEffect(() => {
    if (!isToolbarVisible) return;

    const repositionToolbar = () => {
      if (!activeMenu) updateToolbarPosition();
      if (activeMenu) updateToolbarMenuPosition();
    };
    const frame = window.requestAnimationFrame(repositionToolbar);

    window.addEventListener("scroll", repositionToolbar, true);
    window.addEventListener("resize", repositionToolbar);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", repositionToolbar, true);
      window.removeEventListener("resize", repositionToolbar);
    };
  }, [isToolbarVisible, activeMenu]);

  // Keep the open submenu aligned when the toolbar or screen changes size.
  useEffect(() => {
    if (!activeMenu || !isToolbarVisible) return;

    const frame = window.requestAnimationFrame(() => {
      updateToolbarPosition();
      updateToolbarMenuPosition();
    });

    window.addEventListener("resize", updateToolbarMenuPosition);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateToolbarMenuPosition);
    };
  }, [activeMenu, isToolbarVisible]);

  // Follow the active text selection and hide the tools when focus leaves.
  useEffect(() => {
    function followSelection() {
      const editor = editorRef.current;
      const selection = window.getSelection();

      if (activeMenu) return;

      // Selection changes caused by typing must not reopen the toolbar.
      if (Date.now() - lastEditorInputAtRef.current < 650) {
        setIsToolbarVisible(false);
        return;
      }

      if (
        editor &&
        selection?.rangeCount &&
        selection.anchorNode &&
        editor.contains(selection.anchorNode)
      ) {
        rememberSelection();
        updateToolbarPosition();
      } else {
        setIsToolbarVisible(false);
      }
    }

    document.addEventListener("selectionchange", followSelection);

    return () => {
      document.removeEventListener("selectionchange", followSelection);
    };
  }, [activeMenu]);

  const selectedNode = savedRangeRef.current?.startContainer;
  const selectedElement = selectedNode instanceof Element
    ? selectedNode
    : selectedNode?.parentElement;
  const isInsideCodeBlock = Boolean(selectedElement?.closest("pre"));
  const isInsideInlineCode = Boolean(
    selectedElement?.closest("code") && !isInsideCodeBlock,
  );

  return (
    <section
      data-inspector-name="INDEX-FEATURE-RESOURCE-BODY-EDITOR"
      data-component="ResourceBodyEditor"
      className="overflow-hidden rounded-2xl border border-color_3 bg-color_1"
    >
      {/* ================================================================== */}
      {/* FLOATING WRITING TOOLS (Keep every common action beside the text)   */}
      {/* ================================================================== */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_IMPORT_TYPES}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];

          if (file?.type.startsWith("image/")) {
            void addDroppedImage(file);
          } else {
            void importFile(file);
          }

          event.target.value = "";
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void addDroppedImage(file);
          event.target.value = "";
        }}
      />

      {/* ================================================================== */}
      {/* CONTINUOUS PAGE (Write and arrange content)                         */}
      {/* ================================================================== */}
      <div className="relative">
        {isToolbarVisible && (
          <div
            ref={toolbarRef}
            data-inspector-name="INDEX-CONTENT-EDITOR-FLOATING-TOOLBAR"
            data-component="ContentEditorFloatingToolbar"
            role="toolbar"
            aria-label="Writing tools"
            style={{
              top: toolbarPosition.top,
              left: toolbarPosition.left,
            }}
            onMouseLeave={(event) => {
              const nextTarget = event.relatedTarget;

              if (
                nextTarget instanceof Node &&
                (
                  event.currentTarget.contains(nextTarget) ||
                  menuRef.current?.contains(nextTarget)
                )
              ) {
                return;
              }

              setActiveMenu(null);
              menuAnchorRef.current = null;
            }}
            className={[
              "fixed z-[80] flex w-[min(680px,calc(100vw-16px))]",
              "flex-nowrap items-center gap-1 overflow-x-auto rounded-2xl border",
              "border-color_3 bg-color_2/95 p-2 shadow-2xl backdrop-blur-xl",
            ].join(" ")}
          >
            <button
              type="button"
              title="Undo"
              aria-label="Undo"
              onPointerDown={(event) => event.preventDefault()}
              onClick={undoEditor}
              className="editor-tool"
            >
              <Undo2 size={17} />
            </button>
            <button
              type="button"
              title="Redo"
              aria-label="Redo"
              onPointerDown={(event) => event.preventDefault()}
              onClick={redoEditor}
              className="editor-tool"
            >
              <Redo2 size={17} />
            </button>
            <span className="mx-1 h-6 border-l border-color_3" />
            <button
              type="button"
              title="Heading styles"
              aria-label="Heading styles"
              aria-expanded={activeMenu === "heading"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("heading", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("heading", event.currentTarget)
              }
              className="editor-tool-label"
            >
              <Heading size={17} />
              <span>Heading</span>
              <ChevronDown size={13} />
            </button>
            <button
              type="button"
              title="Bold"
              aria-label="Bold"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => runCommand("bold")}
              className="editor-tool"
            >
              <Bold size={17} />
            </button>
            <button
              type="button"
              title="Italic"
              aria-label="Italic"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => runCommand("italic")}
              className="editor-tool"
            >
              <Italic size={17} />
            </button>
            <button
              type="button"
              title="Add link"
              aria-label="Add link"
              onPointerDown={(event) => event.preventDefault()}
              onClick={addLink}
              className="editor-tool"
            >
              <Link2 size={17} />
            </button>
            <button
              type="button"
              title="List styles"
              aria-label="List styles"
              aria-expanded={activeMenu === "list"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("list", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("list", event.currentTarget)
              }
              className="editor-tool"
            >
              <List size={17} />
              <ChevronDown size={13} />
            </button>
            <button
              type="button"
              title="Quote"
              aria-label="Quote"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => runCommand("formatBlock", "blockquote")}
              className="editor-tool"
            >
              <Quote size={17} />
            </button>
            <button
              type="button"
              title="Code styles"
              aria-label="Code styles"
              aria-expanded={activeMenu === "code"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("code", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("code", event.currentTarget)
              }
              className="editor-tool"
            >
              <Code2 size={17} />
              <ChevronDown size={13} />
            </button>
            <button
              type="button"
              title="Text color"
              aria-label="Text color"
              aria-expanded={activeMenu === "color"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("color", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("color", event.currentTarget)
              }
              className="editor-tool"
            >
              <Palette size={17} />
            </button>
            <button
              type="button"
              title="Text highlight"
              aria-label="Text highlight"
              aria-expanded={activeMenu === "highlight"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("highlight", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("highlight", event.currentTarget)
              }
              className="editor-tool"
            >
              <Highlighter size={17} />
            </button>
            <button
              type="button"
              title="More writing tools"
              aria-label="More writing tools"
              aria-expanded={activeMenu === "more"}
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  openToolbarMenu("more", event.currentTarget);
                }
              }}
              onClick={(event) =>
                toggleToolbarMenu("more", event.currentTarget)
              }
              className="editor-tool"
            >
              <MoreHorizontal size={18} />
            </button>

            {activeMenu && createPortal(
              <div
                ref={menuRef}
                onMouseLeave={(event) => {
                  const nextTarget = event.relatedTarget;

                  if (
                    nextTarget instanceof Node &&
                    (
                      toolbarRef.current?.contains(nextTarget) ||
                      menuRef.current?.contains(nextTarget)
                    )
                  ) {
                    return;
                  }

                  setActiveMenu(null);
                  menuAnchorRef.current = null;
                }}
                data-inspector-name="INDEX-CONTENT-EDITOR-TOOLBAR-MENU"
                data-component="ContentEditorToolbarMenu"
                style={{ left: menuLeft, top: menuTop }}
                className={[
                  "fixed z-[90] min-w-52 max-w-[calc(100vw-16px)]",
                  "max-h-[calc(100vh-16px)] overflow-y-auto rounded-xl",
                  "border border-color_3 bg-color_2 p-2 shadow-2xl",
                ].join(" ")}
              >
                {activeMenu === "color" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      Text color
                    </p>
                    <div className="grid grid-cols-4 gap-2 px-3 py-2">
                      {[...new Set([...TEXT_COLORS, ...customTextColors])].map((color) => (
                        <button
                          key={color}
                          type="button"
                          title={"Use " + color}
                          aria-label={"Set text color " + color}
                          onPointerDown={(event) => event.preventDefault()}
                          onClick={() => applyTextStyle("color", color)}
                          className="h-8 w-8 rounded-full border border-color_3 shadow-sm transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <label className="flex items-center justify-between gap-3 border-t border-color_3 px-3 py-3 text-sm">
                      <span>Custom color</span>
                      <input
                        type="color"
                        aria-label="Choose custom text color"
                        defaultValue="#2563EB"
                        onChange={(event) =>
                          rememberCustomColor("color", event.currentTarget.value)
                        }
                        className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                    </label>
                  </>
                )}

                {activeMenu === "highlight" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      Text highlight
                    </p>
                    <div className="grid grid-cols-4 gap-2 px-3 py-2">
                      {[...new Set([...HIGHLIGHT_COLORS, ...customHighlightColors])].map((color) => (
                        <button
                          key={color}
                          type="button"
                          title={"Highlight with " + color}
                          aria-label={"Highlight text " + color}
                          onPointerDown={(event) => event.preventDefault()}
                          onClick={() =>
                            applyTextStyle("backgroundColor", color)
                          }
                          className="h-8 w-8 rounded-lg border border-color_3 shadow-sm transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <label className="flex items-center justify-between gap-3 border-t border-color_3 px-3 py-3 text-sm">
                      <span>Custom highlight</span>
                      <input
                        type="color"
                        aria-label="Choose custom highlight color"
                        defaultValue="#FEF08A"
                        onChange={(event) =>
                          rememberCustomColor(
                            "backgroundColor",
                            event.currentTarget.value,
                          )
                        }
                        className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                    </label>
                  </>
                )}

                {activeMenu === "heading" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      Turn this into
                    </p>
                    {[
                      { label: "Heading 1", detail: "Main title", value: "h1" },
                      { label: "Heading 2", detail: "Section title", value: "h2" },
                      { label: "Heading 3", detail: "Small heading", value: "h3" },
                      { label: "Paragraph", detail: "Regular text", value: "p" },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => runCommand("formatBlock", item.value)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                      >
                        <span className="font-semibold">{item.label}</span>
                        <span className="text-xs text-color_5">{item.detail}</span>
                      </button>
                    ))}
                  </>
                )}

                {activeMenu === "code" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      Code format
                    </p>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={applyInlineCode}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <Code2 size={16} />
                      <span><strong>Inline code</strong><small className="block text-xs text-color_5">For a word or short line</small></span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={applyCodeBlock}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <Code2 size={16} />
                      <span><strong>Code block</strong><small className="block text-xs text-color_5">For a full code sample</small></span>
                    </button>
                    {(isInsideCodeBlock || isInsideInlineCode) && (
                      <button
                        type="button"
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={removeCodeFormatting}
                        className="mt-1 flex w-full items-center gap-3 rounded-lg border-t border-color_3 px-3 py-3 text-left text-sm hover:bg-color_3"
                      >
                        <X size={16} />
                        <span>
                          <strong>Turn back into normal text</strong>
                          <small className="block text-xs text-color_5">
                            Keep the text and its formatting
                          </small>
                        </span>
                      </button>
                    )}
                  </>
                )}

                {activeMenu === "list" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      List format
                    </p>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => runCommand("insertUnorderedList")}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <List size={16} /> Bulleted list
                    </button>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => runCommand("insertOrderedList")}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <ListOrdered size={16} /> Numbered list
                    </button>
                  </>
                )}

                {activeMenu === "more" && (
                  <>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">
                      More actions
                    </p>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        restoreSavedSelection();
                        insertHtmlAtCursor("<hr /><p><br /></p>");
                        setActiveMenu(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <Minus size={16} /> Divider
                    </button>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        rememberSelection();
                        setActiveMenu(null);
                        imageInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <ImagePlus size={16} /> Add image
                    </button>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        rememberSelection();
                        setActiveMenu(null);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <FileUp size={16} /> Import content
                    </button>
                    <button
                      type="button"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setActiveMenu(null);
                        exportMarkdown();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-color_3"
                    >
                      <Download size={16} /> Export Markdown
                    </button>
                  </>
                )}
              </div>,
              document.body,
            )}
          </div>
        )}

        {linkDialogOpen && (
          <div
            data-inspector-name="INDEX-CONTENT-EDITOR-LINK-POPOVER"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setLinkDialogOpen(false);
              }
            }}
          >
            <div className="w-full max-w-md rounded-2xl border border-color_3 bg-color_2 p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-color_4">Add a link</h3>
                  <p className="mt-1 text-xs text-color_5">Give readers a clear path to the source.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLinkDialogOpen(false)}
                  aria-label="Close link dialog"
                  className="rounded-lg p-2 hover:bg-color_3"
                >
                  <X size={17} />
                </button>
              </div>
              <label className="mt-4 block text-xs font-semibold text-color_5">
                Link URL
                <input
                  autoFocus
                  type="url"
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveLink();
                    if (event.key === "Escape") setLinkDialogOpen(false);
                  }}
                  placeholder="https://example.com"
                  className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none focus:border-color_6"
                />
              </label>
              <label className="mt-3 block text-xs font-semibold text-color_5">
                Link text
                <input
                  value={linkText}
                  onChange={(event) => setLinkText(event.target.value)}
                  placeholder="Text readers will click"
                  className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none focus:border-color_6"
                />
              </label>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkDialogOpen(false)}
                  className="rounded-lg px-4 py-2.5 text-xs font-semibold text-color_5 hover:bg-color_3"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveLink}
                  className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Add link
                </button>
              </div>
            </div>
          </div>
        )}

        <div
          ref={editorRef}
          onPointerDown={handleImageResizeStart}
          onPointerMove={handleImageResizeMove}
          onPointerUp={handleImageResizeEnd}
          onPointerCancel={handleImageResizeEnd}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="Write your resource"
          aria-multiline="true"
          spellCheck
          onInput={handleEditorInput}
          onChange={handleCodeLanguageChange}
          onBlur={refreshCodeBlockHighlighting}
          onPaste={handlePaste}
          onDrop={handleDrop}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onMouseUp={() => {
            lastEditorInputAtRef.current = 0;
            rememberSelection();
            updateToolbarPosition();
            syncValue();
          }}
          onTouchEnd={() => {
            lastEditorInputAtRef.current = 0;
            rememberSelection();
            updateToolbarPosition();
            syncValue();
          }}
          onDragOver={(event) => {
            if (
              draggedImageRef.current ||
              event.dataTransfer.files.length ||
              event.dataTransfer.types.includes("Files") ||
              event.dataTransfer.types.includes("text/plain") ||
              event.dataTransfer.types.includes(
                "application/x-index-image-block",
              )
            ) {
              event.preventDefault();
            }
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={() => {
            rememberSelection();

            if (Date.now() - lastEditorInputAtRef.current < 650) {
              setIsToolbarVisible(false);
              return;
            }

            updateToolbarPosition();
            if (window.getSelection()?.toString()) setActiveMenu(null);
          }}
          onClick={() => {
            lastEditorInputAtRef.current = 0;
            rememberSelection();
            updateToolbarPosition();
            setActiveMenu(null);
          }}
          className={[
            "index-writing-canvas min-h-[520px] px-5 py-7 text-base",
            "leading-8 text-color_4 outline-none sm:px-10 sm:py-10",
          ].join(" ")}
          data-placeholder={EDITOR_PLACEHOLDER}
        />
      </div>

      {/* ================================================================== */}
      {/* QUIET STATUS (Show feedback without interrupting writing)          */}
      {/* ================================================================== */}
      <div
        className={[
          "flex flex-wrap items-center justify-between gap-2 border-t",
          "border-color_3 px-4 py-2 text-xs text-color_5",
        ].join(" ")}
      >
        <span>{message || DEFAULT_EDITOR_MESSAGE}</span>
        <span>{value.length.toLocaleString()} characters</span>
      </div>

      <style jsx>{`
        .editor-tool {
          display: inline-flex;
          min-width: 36px;
          height: 36px;
          align-items: center;
          justify-content: center;
          gap: 5px;
          border-radius: 9px;
          color: var(--color-color_5);
        }
        .editor-tool-label {
          display: inline-flex;
          min-height: 36px;
          align-items: center;
          justify-content: center;
          gap: 6px;
          border-radius: 9px;
          padding: 0 9px;
          color: var(--color-color_5);
          font-size: 12px;
          font-weight: 600;
        }
        .editor-tool:focus-visible,
        .editor-tool-label:focus-visible {
          outline: 2px solid var(--color-color_6);
          outline-offset: 2px;
        }
        .editor-tool:hover {
          background: var(--color-color_3);
          color: var(--color-color_4);
        }
        .index-writing-canvas:empty::before {
          color: var(--color-color_5);
          content: attr(data-placeholder);
          pointer-events: none;
        }
        .index-writing-canvas :global(h1) {
          margin: 1.4rem 0 0.8rem;
          font-size: 2rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .index-writing-canvas :global(h2) {
          margin: 1.25rem 0 0.65rem;
          font-size: 1.5rem;
          font-weight: 650;
          line-height: 1.3;
        }
        .index-writing-canvas :global(h3) {
          margin: 1rem 0 0.5rem;
          font-size: 1.2rem;
          font-weight: 650;
        }
        .index-writing-canvas :global(p) {
          margin: 0.7rem 0;
          min-height: 1.5rem;
        }
        .index-writing-canvas :global(blockquote) {
          margin: 1rem 0;
          border-left: 3px solid var(--color-color_6);
          padding: 0.25rem 0 0.25rem 1rem;
          color: var(--color-color_5);
        }
        .index-writing-canvas :global(pre) {
          max-width: 100%;
          margin: 1rem 0;
          overflow-x: hidden;
          border-radius: 0.8rem;
          background: var(--color-color_3);
          padding: 0.85rem 1rem 1rem;
          font-family: ui-monospace, monospace;
          font-size: 0.85rem;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          word-break: normal;
        }
        .index-writing-canvas :global(.index-code-toolbar) {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin: 0 0 0.75rem;
          color: var(--color-color_5);
          font: 600 0.65rem/1.2 ui-sans-serif, sans-serif;
          letter-spacing: 0.12em;
        }
        .index-writing-canvas :global(.index-code-toolbar select) {
          max-width: 55%;
          border: 1px solid var(--color-color_3);
          border-radius: 0.5rem;
          background: var(--color-color_2);
          padding: 0.35rem 0.55rem;
          color: var(--color-color_4);
          font: 500 0.75rem/1.2 ui-sans-serif, sans-serif;
          letter-spacing: normal;
        }
        .index-writing-canvas :global(code) {
          border-radius: 0.25rem;
          background: var(--color-color_3);
          padding: 0.1rem 0.25rem;
          font-family: ui-monospace, monospace;
          font-size: 0.9em;
        }
        .index-writing-canvas :global(pre code) {
          display: block;
          background: transparent;
          padding: 0;
          white-space: inherit;
          overflow-wrap: inherit;
        }
        .index-writing-canvas :global(.hljs-keyword),
        .index-writing-canvas :global(.hljs-selector-tag),
        .index-writing-canvas :global(.hljs-literal) { color: #C084FC; }
        .index-writing-canvas :global(.hljs-string),
        .index-writing-canvas :global(.hljs-regexp),
        .index-writing-canvas :global(.hljs-template-tag) { color: #86EFAC; }
        .index-writing-canvas :global(.hljs-number) { color: #FCA5A5; }
        .index-writing-canvas :global(.hljs-comment),
        .index-writing-canvas :global(.hljs-quote) {
          color: #94A3B8;
          font-style: italic;
        }
        .index-writing-canvas :global(.hljs-tag),
        .index-writing-canvas :global(.hljs-name),
        .index-writing-canvas :global(.hljs-attr) { color: #67E8F9; }
        .index-writing-canvas :global(.hljs-built_in),
        .index-writing-canvas :global(.hljs-builtin-name) { color: #FDE68A; }
        .index-writing-canvas :global(.hljs-type),
        .index-writing-canvas :global(.hljs-title.class_) { color: #67E8F9; }
        .index-writing-canvas :global(.hljs-title.function_),
        .index-writing-canvas :global(.hljs-title.function),
        .index-writing-canvas :global(.hljs-function) { color: #93C5FD; }
        .index-writing-canvas :global(.hljs-property),
        .index-writing-canvas :global(.hljs-attribute) { color: #FCD34D; }
        .index-writing-canvas :global(.hljs-operator),
        .index-writing-canvas :global(.hljs-punctuation) { color: #F9A8D4; }
        .index-writing-canvas :global(ul),
        .index-writing-canvas :global(ol) {
          margin: 0.8rem 0;
          padding-left: 1.6rem;
        }
        .index-writing-canvas :global(ul) { list-style: disc; }
        .index-writing-canvas :global(ol) { list-style: decimal; }
        .index-writing-canvas :global(figure) {
          position: relative;
          display: block;
          min-width: 160px;
          max-width: 100%;
          margin: 1.25rem 0;
          overflow: hidden;
          resize: none;
          border-radius: 0.8rem;
          padding: 0.25rem;
          background: var(--color-color_2);
        }
        .index-writing-canvas :global(figure::after) {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 28px;
          height: 28px;
          border-right: 3px solid var(--color-color_6);
          border-bottom: 3px solid var(--color-color_6);
          border-bottom-right-radius: 0.8rem;
          content: "";
          cursor: nwse-resize;
          touch-action: none;
        }
        .index-writing-canvas :global(figure img) {
          display: block;
          width: 100%;
          max-width: 100%;
          border-radius: 0.55rem;
        }
        .index-writing-canvas :global(figcaption) {
          padding: 0.4rem 0.2rem;
          color: var(--color-color_5);
          font-size: 0.75rem;
          line-height: 1.4;
        }
        .index-writing-canvas :global(table) {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .index-writing-canvas :global(th),
        .index-writing-canvas :global(td) {
          border: 1px solid var(--color-color_3);
          padding: 0.5rem;
          text-align: left;
        }
        @media (max-width: 640px) {
          .index-writing-canvas { min-height: 420px; padding: 1.25rem; }
          .index-writing-canvas :global(figure::after) {
            width: 32px;
            height: 32px;
          }
        }
      `}</style>
    </section>
  );
}
