"use client";

// SA-GATHER-RICH-TEXT-EDITOR
// Let people write clean notes and keep code blocks readable in one editor.
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent } from "react";
import { uploadGatherImage } from "../image-upload.engine";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  Bold, BookmarkPlus, Code2, Copy, GripVertical, Heading1, Heading2,
  ImagePlus, Italic, Link2, List, ListChecks, ListOrdered, Minus, MoreHorizontal,
  Quote, Redo2, Star, Strikethrough, Table2, Trash2, Underline as UnderlineIcon, Undo2,
} from "lucide-react";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, EditorContent } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Extension, type JSONContent } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { TableKit } from "@tiptap/extension-table";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { common, createLowlight } from "lowlight";
import { Button } from "../../../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../../../components/ui/dropdown-menu";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "../../../components/ui/tooltip";

const lowlight = createLowlight(common);

// Give blocks a quiet ID so Gather can capture the exact paragraph or list item.
const BlockIdentity = Extension.create({
  name: "gatherBlockIdentity",
  addGlobalAttributes() {
    return [{
      types: [
        "paragraph", "heading", "blockquote", "codeBlock",
        "listItem", "taskItem", "image", "table",
      ],
      attributes: {
        gatherBlockId: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-gather-block-id"),
          renderHTML: (attributes) => ({
            ...(attributes.gatherBlockId ? { "data-gather-block-id": attributes.gatherBlockId } : {}),
            draggable: "true",
          }),
        },
      },
    }];
  },
  addProseMirrorPlugins() {
    const blockTypes = new Set([
      "paragraph", "heading", "blockquote", "codeBlock",
      "listItem", "taskItem", "image", "table",
    ]);
    // Scan once for existing blocks, then only rescan when a transaction inserts block nodes.
    let hasInitializedBlockIds = false;
    return [new Plugin({
      appendTransaction: (transactions, _oldState, newState) => {
        if (!transactions.some((transaction) => transaction.docChanged)) return null;
        const insertsBlockNode = transactions.some((transaction) => transaction.steps.some((step) => {
          const slicedStep = step as unknown as {
            slice?: { content?: { descendants: (callback: (node: { type: { name: string } }) => void) => void } };
          };
          let foundBlock = false;
          slicedStep.slice?.content?.descendants((node) => {
            if (blockTypes.has(node.type.name)) foundBlock = true;
          });
          return foundBlock;
        }));
        if (hasInitializedBlockIds && !insertsBlockNode) return null;
        const seen = new Set<string>();
        const transaction = newState.tr;
        newState.doc.descendants((node, position) => {
          if (!blockTypes.has(node.type.name)) return;
          const currentId = node.attrs.gatherBlockId;
          const isDuplicate = typeof currentId === "string" && seen.has(currentId);
          if (typeof currentId !== "string" || !currentId || isDuplicate) {
            transaction.setNodeMarkup(position, undefined, {
              ...node.attrs,
              gatherBlockId: crypto.randomUUID(),
            });
          } else {
            seen.add(currentId);
          }
        });
        hasInitializedBlockIds = true;
        return transaction.docChanged ? transaction : null;
      },
    })];
  },
});

function GatherResizableImageNodeView({ node, updateAttributes }: NodeViewProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const width = typeof node.attrs.width === "number" ? node.attrs.width : null;

  function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = width ?? imageRef.current?.getBoundingClientRect().width ?? 320;

    function handleMove(moveEvent: PointerEvent) {
      const nextWidth = Math.max(120, Math.min(1200, startWidth + moveEvent.clientX - startX));
      updateAttributes({ width: Math.round(nextWidth) });
    }
    function handleUp() {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    }
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp, { once: true });
  }

  return (
    <NodeViewWrapper
      className="gather-image-node-view"
      data-gather-block-id={String(node.attrs.gatherBlockId ?? "")}
      data-resource-id={String(node.attrs.resourceId ?? "")}
      draggable={true}
    >
      <img
        ref={imageRef}
        src={String(node.attrs.src ?? "")}
        alt={String(node.attrs.alt ?? "")}
        title={String(node.attrs.title ?? "")}
        style={{ width: width ? `${width}px` : "auto" }}
        draggable={false}
      />
      <button
        type="button"
        className="gather-image-resize-handle"
        aria-label="Resize image"
        title="Drag to resize"
        onPointerDown={startResize}
      />
    </NodeViewWrapper>
  );
}

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute("width");
          return value ? Number(value) : null;
        },
        renderHTML: (attributes) => attributes.width
          ? { width: attributes.width }
          : {},
      },
      resourceId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-resource-id"),
        renderHTML: (attributes) => attributes.resourceId
          ? { "data-resource-id": attributes.resourceId }
          : {},
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(GatherResizableImageNodeView);
  },
});
const LANGUAGES = [
  ["plaintext", "Plain text"], ["javascript", "JavaScript"],
  ["typescript", "TypeScript"], ["jsx", "JSX"], ["tsx", "TSX"],
  ["python", "Python"], ["html", "HTML"], ["css", "CSS"],
  ["json", "JSON"], ["sql", "SQL"], ["bash", "Bash"],
  ["markdown", "Markdown"], ["yaml", "YAML"], ["java", "Java"],
  ["c", "C"], ["cpp", "C++"], ["go", "Go"], ["rust", "Rust"],
  ["php", "PHP"], ["ruby", "Ruby"], ["xml", "XML"],
] as const;

function GatherCodeBlockNodeView({ node, updateAttributes }: NodeViewProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = window.setTimeout(() => setIsCopied(false), 1400);
    return () => window.clearTimeout(timeout);
  }, [isCopied]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setIsCopied(true);
    } catch {
      setIsCopied(false);
    }
  }

  const language = typeof node.attrs.language === "string"
    ? node.attrs.language
    : "plaintext";

  return (
    <NodeViewWrapper
      className="gather-code-block my-4"
      data-gather-block-id={String(node.attrs.gatherBlockId ?? "")}
      draggable={true}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <Select value={language} onValueChange={(value) => updateAttributes({ language: value })}>
          <SelectTrigger aria-label="Code language" className="h-8 w-36 border-white/15 bg-white/5 text-xs text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" size="sm" variant="ghost" onClick={copyCode} className="h-8 text-xs text-white hover:bg-white/10 hover:text-white">
          {isCopied ? "Copied" : "Copy code"}
        </Button>
      </div>
      <div className="flex min-w-0 items-stretch">
        <div aria-hidden="true" className="select-none border-r border-white/10 px-3 py-4 text-right font-mono text-xs leading-[1.7] text-white/40">
          {node.textContent.split("\n").map((_, index) => <div key={index}>{index + 1}</div>)}
        </div>
        <pre className="!min-w-0 !flex-1 !p-4"><NodeViewContent as="code" /></pre>
      </div>
    </NodeViewWrapper>
  );
}

const HighlightedCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(GatherCodeBlockNodeView);
  },
});

export type GatherEditorChange = {
  document: JSONContent;
  text: string;
};

type GatherCaptureKind = "note" | "code" | "idea" | "tip" | "quote" | "task";
type GatherBlockCapture = { id: string; title: string; content: string; type: "note" | "code"; resourceId?: string; document: Record<string, unknown> };
type RichTextEditorProps = {
  value?: JSONContent | null;
  placeholder?: string;
  appearance?: "default" | "minimal";
  onImageUploaded?: (resource: unknown) => void;
  onBlockDragStart?: (event: DragEvent) => void;
  onCaptureBlock?: (block: GatherBlockCapture, type: GatherCaptureKind, isFavorite: boolean, document: JSONContent) => void;
  onChange: (value: GatherEditorChange) => void;
};

export function RichTextEditor({
  value,
  placeholder = "Start writing...",
  appearance = "default",
  onImageUploaded,
  onBlockDragStart,
  onCaptureBlock,
  onChange,
}: RichTextEditorProps) {
  const [slashMenu, setSlashMenu] = useState<{ from: number; to: number; query: string } | null>(null);
  const [imagePasteError, setImagePasteError] = useState("");
  const [hoveredBlock, setHoveredBlock] = useState<{ id: string; top: number; left: number } | null>(null);
  const hoveredBlockElementRef = useRef<HTMLElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const editorShellRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const pendingChangeTimerRef = useRef<number | null>(null);
  const pendingChangeFlushRef = useRef<(() => void) | null>(null);
  const lastLocalDocumentRef = useRef<JSONContent | null>(null);
  const lastSyncedValueRef = useRef(value);
  onChangeRef.current = onChange;

  const extensions = useMemo(() => [
    StarterKit.configure({ codeBlock: false }),
    Underline,
    Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
    ResizableImage.configure({ inline: false, allowBase64: false }),
    BlockIdentity,
    Placeholder.configure({ placeholder }),
    HighlightedCodeBlock.configure({
      lowlight,
      defaultLanguage: "plaintext",
      enableTabIndentation: true,
      tabSize: 2,
    }),
    TableKit.configure({ table: { resizable: true } }),
    TaskList,
    TaskItem.configure({ nested: true }),
  ], [appearance, placeholder]);

  const editor = useEditor({
    extensions,
    content: value ?? { type: "doc", content: [{ type: "paragraph" }] },
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `gather-editor-content min-h-[220px] focus:outline-none ${appearance === "minimal" ? "gather-editor-minimal" : "px-4 py-4"}`,
        "aria-label": "Document editor",
      },
      handleDOMEvents: {
        dragstart: (_view, event) => {
          onBlockDragStart?.(event as DragEvent);
          return false;
        },
        blur: () => {
          if (pendingChangeTimerRef.current !== null) {
            window.clearTimeout(pendingChangeTimerRef.current);
            pendingChangeTimerRef.current = null;
            pendingChangeFlushRef.current?.();
          }
          return false;
        },
      },
    },
    handlePaste: (view, event) => {
      const imageFiles = Array.from(event.clipboardData?.items ?? [])
        .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file));
      if (!imageFiles.length) return false;

      event.preventDefault();
      setImagePasteError("");
      void (async () => {
        try {
          for (const file of imageFiles) {
            const resource = await uploadGatherImage(file);
            onImageUploaded?.(resource);
            const image = view.state.schema.nodes.image.create({
              src: "/api/resource-hub/files/" + resource.fileId,
              alt: resource.fileName || file.name || "Pasted image",
              resourceId: resource.id ?? null,
            });
            view.dispatch(view.state.tr.replaceSelectionWith(image));
          }
        } catch (error) {
          setImagePasteError(
            error instanceof Error ? error.message : "The pasted image could not be saved.",
          );
        }
      })();
      return true;
    },
    onUpdate: ({ editor: activeEditor }) => {
      // Keep the live editor local; React only receives a snapshot after typing settles.
      if (pendingChangeTimerRef.current !== null) window.clearTimeout(pendingChangeTimerRef.current);
      pendingChangeFlushRef.current = () => {
        const document = activeEditor.getJSON();
        lastLocalDocumentRef.current = document;
        onChangeRef.current({ document, text: activeEditor.getText() });
        pendingChangeTimerRef.current = null;
      };
      pendingChangeTimerRef.current = window.setTimeout(() => pendingChangeFlushRef.current?.(), 1200);
    },
    onSelectionUpdate: ({ editor: activeEditor }) => {
      detectSlashCommand(activeEditor);
      activateSelectionBlock(activeEditor);
    },
  });

  function detectSlashCommand(activeEditor: NonNullable<typeof editor>) {
    if (!activeEditor || activeEditor.isActive("codeBlock")) {
      setSlashMenu(null);
      return;
    }
    const { $from } = activeEditor.state.selection;
    if (!$from.parent.isTextblock) {
      setSlashMenu(null);
      return;
    }
    const beforeCursor = $from.parent.textBetween(0, $from.parentOffset, "\n");
    const match = /(^|\s)\/([a-z-]*)$/i.exec(beforeCursor);
    if (!match) {
      setSlashMenu(null);
      return;
    }
    const from = $from.pos - match[0].length + match[1].length;
    setSlashMenu({ from, to: $from.pos, query: match[2] });
  }

  useEffect(() => {
    if (!editor || !value || value === lastSyncedValueRef.current) return;
    // Parent echoes of this editor snapshot must never re-parse the document.
    if (value === lastLocalDocumentRef.current) {
      lastSyncedValueRef.current = value;
      return;
    }
    editor.commands.setContent(value, { emitUpdate: false });
    lastSyncedValueRef.current = value;
  }, [editor, value]);

  useEffect(() => () => {
    if (pendingChangeTimerRef.current !== null) window.clearTimeout(pendingChangeTimerRef.current);
    pendingChangeFlushRef.current?.();
  }, []);

  if (!editor) {
    return <div className="min-h-[220px] animate-pulse rounded-xl bg-muted" />;
  }

  function removeBlockHighlight(element: HTMLElement | null) {
    if (!element) return;
    element.removeAttribute("data-gather-block-hovered");
    element.style.removeProperty("background-color");
    element.style.removeProperty("outline");
    element.style.removeProperty("outline-offset");
    element.style.removeProperty("border-radius");
    element.style.removeProperty("box-shadow");
  }

  function clearBlockHover() {
    removeBlockHighlight(hoveredBlockElementRef.current);
    hoveredBlockElementRef.current = null;
    setHoveredBlock(null);
  }

  function activateBlock(id: string, element: HTMLElement) {
    if (hoveredBlockElementRef.current !== element) {
      removeBlockHighlight(hoveredBlockElementRef.current);
      hoveredBlockElementRef.current = element;
    }
    // Inline styles make the active block visible even if the theme stylesheet misses the editor.
    element.setAttribute("data-gather-block-hovered", "true");
    element.style.setProperty("background-color", "color-mix(in srgb, var(--muted) 88%, transparent)", "important");
    element.style.setProperty("outline", "2px solid color-mix(in srgb, var(--muted-foreground) 58%, transparent)", "important");
    element.style.setProperty("outline-offset", "2px", "important");
    element.style.setProperty("border-radius", "0.4rem", "important");
    element.style.setProperty("box-shadow", "0 0 0 2px color-mix(in srgb, var(--muted-foreground) 12%, transparent)", "important");
    showBlockToolbar(id, element);
  }

  function showBlockToolbar(id: string, element: HTMLElement) {
    const shell = editorShellRef.current;
    if (!shell) return;
    const shellRect = shell.getBoundingClientRect();
    const blockRect = element.getBoundingClientRect();
    const width = 190;
    // Keep block actions in the right gutter and the drag grip in the reserved left gutter.
    const left = Math.max(4, shell.clientWidth - width - 6);
    const top = Math.max(6, blockRect.top - shellRect.top - 2);
    setHoveredBlock((current) => current?.id === id && Math.abs(current.top - top) < 2
      ? current : { id, top, left });
  }

  function activateSelectionBlock(activeEditor: NonNullable<typeof editor>) {
    const { $from } = activeEditor.state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      const id = node.attrs.gatherBlockId;
      if (typeof id !== "string" || !id) continue;
      const position = $from.before(depth);
      const dom = activeEditor.view.nodeDOM(position);
      if (dom instanceof HTMLElement) {
        activateBlock(id, dom);
        return;
      }
    }
  }

  function findBlock(id: string) {
    let found: { node: ProseMirrorNode; position: number } | null = null;
    editor.state.doc.descendants((node, position) => {
      if (node.attrs.gatherBlockId === id) { found = { node, position }; return false; }
    });
    return found;
  }

  function getBlockCapture(id: string): GatherBlockCapture | null {
    const found = findBlock(id);
    if (!found) return null;
    const node = found.node;
    const content = node.textContent.trim();
    if (!content && node.type.name !== "image") return null;
    const blockDocument = node.type.name === "listItem"
      ? { type: "doc", content: [{ type: "bulletList", content: [node.toJSON()] }] }
      : node.type.name === "taskItem"
        ? { type: "doc", content: [{ type: "taskList", content: [node.toJSON()] }] }
        : { type: "doc", content: [node.toJSON()] };
    return {
      id,
      title: content.split(/\s+/).slice(0, 10).join(" ").slice(0, 72) || "Captured image",
      content,
      type: node.type.name === "codeBlock" ? "code" : "note",
      ...(typeof node.attrs.resourceId === "string" ? { resourceId: node.attrs.resourceId } : {}),
      document: blockDocument,
    };
  }

  function copyHoveredBlock() {
    if (!hoveredBlock) return;
    const block = getBlockCapture(hoveredBlock.id);
    if (block) void navigator.clipboard.writeText(block.content);
  }

  function startBlockDrag(event: ReactDragEvent<HTMLButtonElement>) {
    if (!hoveredBlock || !event.dataTransfer) return;
    const block = getBlockCapture(hoveredBlock.id);
    if (!block) { event.preventDefault(); return; }
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("application/x-gather-block", JSON.stringify(block));
    event.dataTransfer.setData("text/plain", block.content);
  }

  function deleteHoveredBlock() {
    if (!hoveredBlock) return;
    const found = findBlock(hoveredBlock.id);
    if (!found) return;
    editor.chain().focus().deleteRange({ from: found.position, to: found.position + found.node.nodeSize }).run();
    clearBlockHover();
  }

  function captureHoveredBlock(type: GatherCaptureKind, favorite = false) {
    if (!hoveredBlock || !onCaptureBlock) return;
    const block = getBlockCapture(hoveredBlock.id);
    if (block) onCaptureBlock(block, type, favorite, editor.getJSON());
  }

  function handleEditorPointer(event: ReactMouseEvent<HTMLDivElement>) {
    const eventTarget = event.target instanceof HTMLElement ? event.target : null;
    if (!eventTarget) return;
    // Keep the active block lit while moving onto either gutter control.
    if (
      eventTarget.closest('[data-component-id="SA-GATHER-BLOCK-ACTION-OVERLAY"]') ||
      eventTarget.closest('[data-component-id="SA-GATHER-BLOCK-DRAG-HANDLE"]')
    ) return;

    let target = eventTarget.closest<HTMLElement>("[data-gather-block-id]");
    let id = target?.dataset.gatherBlockId;

    // Resolve the block from ProseMirror coordinates if a nested node view hides its ID from the event target.
    if (!target || !id) {
      const hit = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
      if (hit) {
        const $position = editor.state.doc.resolve(hit.pos);
        for (let depth = $position.depth; depth > 0; depth -= 1) {
          const node = $position.node(depth);
          const nodeId = node.attrs.gatherBlockId;
          if (typeof nodeId !== "string" || !nodeId) continue;
          const dom = editor.view.nodeDOM($position.before(depth));
          if (dom instanceof HTMLElement) {
            target = dom;
            id = nodeId;
            break;
          }
        }
      }
    }

    if (!target || !id) {
      activateSelectionBlock(editor);
      return;
    }
    activateBlock(id, target);
  }

  function addLink() {
    const href = window.prompt("Paste a web address");
    if (!href) return;
    try {
      const parsed = new URL(href);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } catch {
      return;
    }
  }

  function addImage() {
    imageInputRef.current?.click();
  }

  async function handleImageFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImagePasteError("");
    try {
      const resource = await uploadGatherImage(file);
      onImageUploaded?.(resource);
      editor.chain().focus().setImage({
        src: "/api/resource-hub/files/" + resource.fileId,
        alt: resource.fileName || file.name || "Saved image",
        resourceId: resource.id ?? null,
      }).run();
    } catch (error) {
      setImagePasteError(error instanceof Error ? error.message : "The image could not be saved.");
    }
  }

  const slashCommands = [
    { label: "Paragraph", keywords: "text paragraph", run: () => editor.chain().focus().setParagraph().run() },
    { label: "Heading 1", keywords: "title h1", run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading 2", keywords: "subtitle h2", run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Bulleted list", keywords: "bullet list", run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Checklist", keywords: "checklist todo tasks", run: () => editor.chain().focus().toggleTaskList().run() },
    { label: "Numbered list", keywords: "number list ordered", run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Quote", keywords: "blockquote", run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Code block", keywords: "code snippet", run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "Table", keywords: "rows columns grid", run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { label: "Divider", keywords: "horizontal rule", run: () => editor.chain().focus().setHorizontalRule().run() },
  ];
  const visibleSlashCommands = slashCommands.filter((command) =>
    `${command.label} ${command.keywords}`.toLowerCase().includes(slashMenu?.query.toLowerCase() ?? "")
  );

  function runSlashCommand(command: (typeof slashCommands)[number]) {
    if (!slashMenu) return;
    editor.chain().focus().deleteRange({ from: slashMenu.from, to: slashMenu.to }).run();
    command.run();
    setSlashMenu(null);
  }

  const tools = [
    { label: "Bold", icon: Bold, active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Underline", icon: UnderlineIcon, active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Strike-through", icon: Strikethrough, active: editor.isActive("strike"), run: () => editor.chain().focus().toggleStrike().run() },
    { label: "Heading 1", icon: Heading1, active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading 2", icon: Heading2, active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Bulleted list", icon: List, active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Checklist", icon: ListChecks, active: editor.isActive("taskList"), run: () => editor.chain().focus().toggleTaskList().run() },
    { label: "Quote", icon: Quote, active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Code block", icon: Code2, active: editor.isActive("codeBlock"), run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "Divider", icon: Minus, active: false, run: () => editor.chain().focus().setHorizontalRule().run() },
    { label: "Table", icon: Table2, active: editor.isActive("table"), run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  ];

  return (
    <div ref={editorShellRef} data-component-id="SA-GATHER-RICH-TEXT-EDITOR" onMouseMove={handleEditorPointer} onClick={handleEditorPointer} onMouseLeave={(event) => { const next = event.relatedTarget; if (next instanceof HTMLElement && next.closest('[data-slot="dropdown-content"]')) return; clearBlockHover(); }} className={appearance === "minimal" ? "relative overflow-visible bg-transparent" : "relative overflow-hidden rounded-xl border bg-card"}>
      <div className={appearance === "minimal" ? "sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-border bg-background/90 p-2 backdrop-blur" : "flex flex-wrap items-center gap-1 border-b bg-muted/60 p-2"}>
        {tools.map(({ label, icon: Icon, active, run }) => (
          <Button
            key={label}
            type="button"
            size="icon"
            variant={active ? "secondary" : "ghost"}
            aria-label={label}
            aria-pressed={active}
            title={label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className="size-8"
          >
            <Icon className="size-4" />
          </Button>
        ))}
        <span className="mx-1 h-6 w-px bg-border" />
        <Button type="button" size="icon" variant="ghost" aria-label="Insert link" title="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={addLink} className="size-8">
          <Link2 className="size-4" />
        </Button>
        <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageFileChange} />
        <Button type="button" size="icon" variant="ghost" aria-label="Upload image" title="Upload image" onMouseDown={(event) => event.preventDefault()} onClick={addImage} className="size-8">
          <ImagePlus className="size-4" />
        </Button>
        <span className="ml-auto flex items-center gap-1">
          <Button type="button" size="icon" variant="ghost" aria-label="Undo" title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} className="size-8">
            <Undo2 className="size-4" />
          </Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Redo" title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} className="size-8">
            <Redo2 className="size-4" />
          </Button>
        </span>
      </div>
      {slashMenu && (
        <div role="listbox" aria-label="Insert a block" className="absolute left-3 top-14 z-40 max-h-64 w-64 overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl">
          <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Insert a block</p>
          {visibleSlashCommands.length ? visibleSlashCommands.map((command) => (
            <button
              key={command.label}
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => runSlashCommand(command)}
              className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
            >
              {command.label}
            </button>
          )) : <p className="px-2.5 py-3 text-sm text-muted-foreground">No matching blocks</p>}
        </div>
      )}
      {imagePasteError && (
        <p className="border-b border-destructive/30 px-3 py-2 text-xs text-destructive" role="alert">
          {imagePasteError}
        </p>
      )}
      <EditorContent editor={editor} />
      {hoveredBlock && (
        <TooltipProvider delayDuration={350}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                data-component-id="SA-GATHER-BLOCK-DRAG-HANDLE"
                type="button"
                size="icon"
                variant="outline"
                aria-label="Drag block"
                title="Drag block"
                draggable
                onDragStart={startBlockDrag}
                className="absolute z-40 size-8 cursor-grab border-border bg-popover text-muted-foreground shadow-md hover:bg-accent hover:text-foreground active:cursor-grabbing"
                style={{ top: hoveredBlock.top, left: 0 }}
              >
                <GripVertical className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Drag this block into a collection or article</TooltipContent>
          </Tooltip>
          <div
            data-component-id="SA-GATHER-BLOCK-ACTION-OVERLAY"
            role="toolbar"
            aria-label="Block actions"
            className="absolute z-30 flex items-center gap-0 rounded-md border border-border/80 bg-popover/95 p-0.5 text-popover-foreground shadow-md backdrop-blur"
            style={{ top: hoveredBlock.top, left: hoveredBlock.left }}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Favourite block" onClick={() => captureHoveredBlock("note", true)}>
                  <Star className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Favourite</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Copy block" onClick={copyHoveredBlock}>
                  <Copy className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy block</TooltipContent>
            </Tooltip>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Save block">
                      <BookmarkPlus className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>Save block as…</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel>Save this block as</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => captureHoveredBlock("note")}>Note</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => captureHoveredBlock("idea")}>Idea</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => captureHoveredBlock("tip")}>Tip</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => captureHoveredBlock("quote")}>Quote</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => captureHoveredBlock("task")}>Task</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => captureHoveredBlock("code")}>Code</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 rounded-sm text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Delete block"
                  onClick={deleteHoveredBlock}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete block</TooltipContent>
            </Tooltip>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="More block actions">
                      <MoreHorizontal className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>More actions</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem disabled>More actions will be added here</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}
