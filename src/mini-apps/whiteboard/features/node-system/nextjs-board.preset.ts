// ============================================================================
// SA-NEXTJS-WHITEBOARD-ROOT-SPINE-PRESET
// Opens the Next.js canvas with a useful architecture backbone, not a blank map.
// Each main section branches from one root spine and gets its own smaller spine.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type {
  WhiteboardFlowNode,
  WhiteboardSpineData,
  WhiteboardBoardSnapshot,
  WhiteboardNodeData,
  SpineSide,
} from "./node.types";

interface SectionPreset {
  id: string;
  title: string;
  subtitle: string;
  side: SpineSide;
  y: number;
  children: Array<{ id: string; title: string; subtitle: string; kind: WhiteboardNodeData["kind"] }>;
}

const SECTIONS: SectionPreset[] = [
  {
    id: "routes", title: "App Router", subtitle: "Routes, layouts, and loading states",
    side: "left", y: 190,
    children: [
      { id: "app-routes", title: "app/", subtitle: "Route segments", kind: "folder" },
      { id: "app-layout", title: "layout.tsx", subtitle: "Shared route frame", kind: "page" },
    ],
  },
  {
    id: "views", title: "Views", subtitle: "Screens people open",
    side: "right", y: 335,
    children: [
      { id: "public-views", title: "public/", subtitle: "Visitor screens", kind: "folder" },
      { id: "admin-views", title: "admin/", subtitle: "Admin screens", kind: "folder" },
    ],
  },
  {
    id: "features", title: "Features", subtitle: "What each screen can do",
    side: "left", y: 480,
    children: [
      { id: "auth-feature", title: "authentication/", subtitle: "Sign-in and access", kind: "feature" },
      { id: "catalog-feature", title: "catalog/", subtitle: "Product and content data", kind: "feature" },
    ],
  },
  {
    id: "engines", title: "Engines", subtitle: "Systems that power features",
    side: "right", y: 625,
    children: [
      { id: "state-engine", title: "state-engine/", subtitle: "Shared app state", kind: "engine" },
      { id: "storage-engine", title: "storage-engine/", subtitle: "Local persistence", kind: "engine" },
    ],
  },
  {
    id: "shared", title: "Shared", subtitle: "Code reused across the app",
    side: "left", y: 770,
    children: [
      { id: "shared-components", title: "components/", subtitle: "Reusable UI", kind: "shared" },
      { id: "shared-types", title: "types/", subtitle: "Common data shapes", kind: "shared" },
    ],
  },
];

function createCard(
  id: string,
  title: string,
  subtitle: string,
  kind: WhiteboardNodeData["kind"],
  x: number,
  y: number,
  side?: SpineSide,
): WhiteboardFlowNode {
  return {
    id,
    type: "whiteboard",
    position: { x, y },
    data: { title, subtitle, description: "", kind, side },
    ...(kind === "root" ? { draggable: false, deletable: false } : {}),
  };
}

function createSpine(
  id: string,
  x: number,
  y: number,
  height: number,
  data: WhiteboardSpineData,
): WhiteboardFlowNode {
  return {
    id,
    type: "spine",
    position: { x, y },
    style: { width: 12, height },
    data,
    draggable: false,
    selectable: false,
    connectable: true,
    deletable: false,
  };
}

export function createNextJsBoard(): WhiteboardBoardSnapshot {
  const nodes: WhiteboardFlowNode[] = [
    createCard(
      "application-root",
      "Next.js Application",
      "The root of this architecture",
      "root",
      640,
      24,
    ),
    createSpine("application-spine", 774, 155, 820, {
      title: "Application root spine",
      hasRootTarget: true,
      handles: SECTIONS.map((section, index) => ({
        id: `section-${index}`,
        side: section.side,
        top: 10 + index * 17.5,
      })),
    }),
  ];

  const edges: Edge[] = [{
    id: "root-to-main-spine",
    source: "application-root",
    sourceHandle: "out",
    target: "application-spine",
    targetHandle: "root-in",
    type: "smoothstep",
    style: { stroke: "#38bdf8", strokeWidth: 2.5 },
  }];

  SECTIONS.forEach((section, index) => {
    const isLeft = section.side === "left";
    const sectionX = isLeft ? 430 : 900;
    const subSpineX = isLeft ? 280 : 1255;
    const childX = isLeft ? 20 : 1490;
    const subSpineId = `${section.id}-spine`;

    nodes.push(
      createCard(
        section.id, section.title, section.subtitle,
        "section", sectionX, section.y, section.side,
      ),
      createSpine(subSpineId, subSpineX, section.y - 2, 126, {
        title: `${section.title} branch spine`,
        hasRootTarget: false,
        parentSide: isLeft ? "right" : "left",
        handles: [
          { id: "child-0", side: section.side, top: 27 },
          { id: "child-1", side: section.side, top: 78 },
        ],
      }),
    );

    edges.push(
      {
        id: `main-spine-to-${section.id}`,
        source: "application-spine",
        sourceHandle: `section-${index}`,
        target: section.id,
        targetHandle: "in",
        type: "smoothstep",
        style: { stroke: "#38bdf8", strokeWidth: 2 },
      },
      {
        id: `${section.id}-to-sub-spine`,
        source: section.id,
        sourceHandle: "out",
        target: subSpineId,
        targetHandle: "parent-in",
        type: "smoothstep",
        style: { stroke: "#64748b", strokeWidth: 1.8 },
      },
    );

    section.children.forEach((child, childIndex) => {
      nodes.push(
        createCard(
          child.id, child.title, child.subtitle, child.kind,
          childX, section.y + 8 + childIndex * 74, section.side,
        ),
      );

      edges.push({
        id: `${subSpineId}-to-${child.id}`,
        source: subSpineId,
        sourceHandle: `child-${childIndex}`,
        target: child.id,
        targetHandle: "in",
        type: "smoothstep",
        style: { stroke: "#64748b", strokeWidth: 1.6 },
      });
    });
  });

  return { nodes, edges };
}
