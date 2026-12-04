// SA-GATHER-INTAKE-DOCUMENT-ENGINE
// Keep document rules in one place so the writing screen stays focused on the work.
import type { JSONContent } from "@tiptap/core";
export type GatherDraggedBlock = { id: string; title: string; content: string; type: "note" | "code"; resourceId?: string; document: Record<string, unknown> };
export const EMPTY_INTAKE_DOCUMENT: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
export function findIntakeBlock(node: JSONContent, blockId: string): JSONContent | null {
  if (node.attrs?.gatherBlockId === blockId) return node;
  for (const child of node.content ?? []) { const found = findIntakeBlock(child, blockId); if (found) return found; }
  return null;
}
function wrapIntakeBlock(block: JSONContent): JSONContent {
  if (block.type === "listItem") return { type: "doc", content: [{ type: "bulletList", content: [block] }] };
  if (block.type === "taskItem") return { type: "doc", content: [{ type: "taskList", content: [block] }] };
  return { type: "doc", content: [block] };
}
export function getIntakeBlockText(block: JSONContent): string {
  if (typeof block.text === "string") return block.text;
  return (block.content ?? []).map(getIntakeBlockText).filter(Boolean).join(" ");
}
export function makeDraggedIntakeBlock(document: JSONContent, blockId: string): GatherDraggedBlock | null {
  const block = findIntakeBlock(document, blockId);
  if (!block) return null;
  const content = getIntakeBlockText(block).trim();
  if (!content && block.type !== "image") return null;
  const title = content.split(/\s+/).slice(0, 10).join(" ").slice(0, 72) || (block.type === "image" ? "Captured image" : "Untitled block");
  return { id: blockId, title, content, type: block.type === "codeBlock" ? "code" : "note", ...(typeof block.attrs?.resourceId === "string" ? { resourceId: block.attrs.resourceId } : {}), document: wrapIntakeBlock(block) as Record<string, unknown> };
}
export function createIntakeSelectionBlock(text: string): GatherDraggedBlock {
  const paragraphs = text.split(/\r?\n+/).map((line) => ({ type: "paragraph", content: line ? [{ type: "text", text: line }] : [] }));
  return { id: `selection-${crypto.randomUUID()}`, title: text.split(/\s+/).slice(0, 10).join(" ").slice(0, 72), content: text, type: "note", document: { type: "doc", content: paragraphs } };
}
export function hasMeaningfulIntakeContent(document: JSONContent): boolean {
  let hasImage = false;
  const inspect = (node: JSONContent) => { if (node.type === "image") hasImage = true; for (const child of node.content ?? []) inspect(child); };
  inspect(document);
  return Boolean(getIntakeBlockText(document).trim() || hasImage);
}
