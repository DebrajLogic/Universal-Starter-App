"use client";

// ============================================================================
// SA-WB-NODE-COMPONENT-REGISTRY
// Maps every saved node kind to its own component folder.
// The canvas keeps one stable React Flow node type; this registry picks the view.
// ============================================================================
import type { ComponentType } from "react";
import type { NodeProps, NodeTypes } from "@xyflow/react";
import type { WhiteboardNodeData, WhiteboardNodeKind } from "../node.types";
import { RootNode } from "./nodes/root/RootNode";
import { SectionNode } from "./nodes/section/SectionNode";
import { NoteNode } from "./nodes/note/NoteNode";
import { FolderNode } from "./nodes/folder/FolderNode";
import { PageNode } from "./nodes/page/PageNode";
import { ComponentNode } from "./nodes/component/ComponentNode";
import { ApiNode } from "./nodes/api/ApiNode";
import { DatabaseNode } from "./nodes/database/DatabaseNode";
import { RouteNode } from "./nodes/route/RouteNode";
import { ViewNode } from "./nodes/view/ViewNode";
import { FeatureNode } from "./nodes/feature/FeatureNode";
import { EngineNode } from "./nodes/engine/EngineNode";
import { SharedNode } from "./nodes/shared/SharedNode";
import { ContainerNode } from "./nodes/container/ContainerNode";
import { RingNode } from "./nodes/ring/RingNode";
import { VerticalSpineNode } from "./nodes/spine/VerticalSpineNode";

const NODE_COMPONENTS: Record<WhiteboardNodeKind, ComponentType<NodeProps>> = {
  root: RootNode,
  section: SectionNode,
  note: NoteNode,
  folder: FolderNode,
  page: PageNode,
  component: ComponentNode,
  api: ApiNode,
  database: DatabaseNode,
  route: RouteNode,
  view: ViewNode,
  feature: FeatureNode,
  engine: EngineNode,
  shared: SharedNode,
  container: ContainerNode,
  ring: RingNode,
};

/** SA-WB-NODE-KIND-DISPATCH — routes saved data to its matching component folder. */
function WhiteboardNodeRenderer(props: NodeProps) {
  const kind = (props.data as WhiteboardNodeData).kind;
  const NodeComponent = NODE_COMPONENTS[kind] ?? NoteNode;
  return <NodeComponent {...props} />;
}

export const WHITEBOARD_NODE_TYPES: NodeTypes = {
  whiteboard: WhiteboardNodeRenderer,
  spine: VerticalSpineNode,
};
