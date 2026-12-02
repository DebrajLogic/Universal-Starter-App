// ============================================================================
// SA-NEXTJS-WHITEBOARD-STARTER-TEMPLATE
// Gives people a useful Next.js starting map instead of a blank canvas.
// Starter files sit beside one quiet spine; only user-made links draw wires.
// ============================================================================
import type { WhiteboardFlowNode, WhiteboardBoardSnapshot, WhiteboardNodeData } from "./node.types";

interface StarterBlock {
  id: string;
  title: string;
  subtitle: string;
  kind: WhiteboardNodeData["kind"];
  side: "left" | "right";
  row: number;
}

// These match the real root-level folders and files in a standard Next.js app.
const STARTER_BLOCKS: StarterBlock[] = [
  { id: "starter-src", title: "src/", subtitle: "App source code", kind: "folder", side: "left", row: 0 },
  { id: "starter-public", title: "public/", subtitle: "Static files", kind: "folder", side: "right", row: 0 },
  { id: "starter-package", title: "package.json", subtitle: "Scripts and dependencies", kind: "page", side: "left", row: 1 },
  { id: "starter-lock", title: "package-lock.json", subtitle: "Locked package versions", kind: "page", side: "right", row: 1 },
  { id: "starter-tsconfig", title: "tsconfig.json", subtitle: "TypeScript settings", kind: "page", side: "left", row: 2 },
  { id: "starter-next-config", title: "next.config.ts", subtitle: "Next.js settings", kind: "page", side: "right", row: 2 },
  { id: "starter-eslint", title: "eslint.config.mjs", subtitle: "Code quality rules", kind: "page", side: "left", row: 3 },
  { id: "starter-gitignore", title: ".gitignore", subtitle: "Files Git skips", kind: "page", side: "right", row: 3 },
  { id: "starter-readme", title: "README.md", subtitle: "Project guide", kind: "page", side: "left", row: 4 },
  { id: "starter-env", title: ".env.example", subtitle: "Example environment keys", kind: "page", side: "right", row: 4 },
  { id: "starter-node-modules", title: "node_modules/", subtitle: "Installed packages", kind: "folder", side: "left", row: 5 },
  { id: "starter-next-cache", title: ".next/", subtitle: "Next.js build cache", kind: "folder", side: "right", row: 5 },
];

function createStarterCard(block: StarterBlock): WhiteboardFlowNode {
  return {
    id: block.id,
    type: "whiteboard",
    position: {
      x: block.side === "left" ? 470 : 960,
      y: 230 + block.row * 142,
    },
    data: {
      title: block.title,
      subtitle: block.subtitle,
      description: "",
      kind: block.kind,
      starter: true,
      treeParentId: "application-root",
    },
    draggable: true,
    deletable: true,
  };
}

export function createNextJsBoard(): WhiteboardBoardSnapshot {
  const nodes: WhiteboardFlowNode[] = [
    {
      id: "application-root",
      type: "whiteboard",
      position: { x: 736, y: 28 },
      style: { width: 132, height: 132 },
      data: {
        title: "Next.js App",
        subtitle: "Rename your project",
        description: "",
        kind: "root",
      },
      draggable: false,
      deletable: false,
    },
    {
      id: "application-spine",
      type: "spine",
      position: { x: 796, y: 160 },
      style: { width: 12, height: 1010 },
      data: {
        title: "Next.js project spine",
        hasRootTarget: false,
        handles: [],
      },
      draggable: false,
      selectable: false,
      connectable: false,
      deletable: false,
    },
    ...STARTER_BLOCKS.map(createStarterCard),
  ];

  // No starter edges are created. The preview uses treeParentId for the first level.
  return { nodes, edges: [], templateVersion: 2 };
}
