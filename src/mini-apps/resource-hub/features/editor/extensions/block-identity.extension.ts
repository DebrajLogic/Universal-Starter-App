// SA-GATHER-BLOCK-IDENTITY-EXTENSION
// Give each movable block a stable ID without scanning the document on every keystroke.
import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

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
export { BlockIdentity };
