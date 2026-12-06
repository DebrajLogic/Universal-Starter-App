// ============================================================================
// SA-WB-MAIN-APP
// Keeps the home page familiar and gives workspace routes their own controls.
// Only the Whiteboard workspace gets the collapsible header.
// ============================================================================
import "./features/engines/core-engines/canvas-engine/whiteboard.css";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/MainApp";

import { WhiteboardHomeView } from "./views/home/WhiteboardHomeView";
import { WhiteboardWorkspaceShell } from "./views/workspace/WhiteboardWorkspaceShell";
import type { WhiteboardMode } from "./features/node-system/node.types";

interface WhiteboardAppProps {
  slug?: string[];
}

export default function WhiteboardApp({ slug = [] }: WhiteboardAppProps) {
  const isHome = slug.length === 0;
  const mode = slug[0] as WhiteboardMode | undefined;

  if (
    !isHome &&
    (slug.length !== 1 || (mode !== "universal" && mode !== "nextjs"))
  ) {
    notFound();
  }

  if (!isHome) {
    return <WhiteboardWorkspaceShell mode={mode!} />;
  }

  return (
    <div
      data-component-id="SA-WB-HOME-SHELL"
      data-inspector-name="Whiteboard home page shell"
      className="flex min-h-screen flex-col bg-color_1 text-color_4"
    >
      <Header
        brandName="Whiteboards"
        brandHref="/whiteboard"
        navItems={[{ label: "All Apps", href: "/" }]}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <WhiteboardHomeView />
      </main>
      <Footer appName="Universal Whiteboard" />
    </div>
  );
}
