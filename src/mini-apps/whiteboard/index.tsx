// ============================================================================
// SA-WHITEBOARD-MAIN-APP
// Routes visitors to the right whiteboard and keeps the shared app frame steady.
// The home screen introduces both tools; each canvas owns its own workspace.
// ============================================================================
import { notFound } from "next/navigation";
import { Footer, Header } from "@/MainApp";
import { WhiteboardHomeView } from "./views/home/WhiteboardHomeView";
import { CanvasWorkspaceView } from "./views/workspace/canvas/CanvasWorkspaceView";
import type { WhiteboardMode } from "./features/node-system/node.types";

interface WhiteboardAppProps {
  slug?: string[];
}

export default function WhiteboardApp({ slug = [] }: WhiteboardAppProps) {
  const isHome = slug.length === 0;
  const mode = slug[0] as WhiteboardMode | undefined;

  if (!isHome && (slug.length !== 1 || (mode !== "universal" && mode !== "nextjs"))) {
    notFound();
  }

  const isWorkspace = !isHome;

  return (
    <div
      data-component-id="SA-WHITEBOARD-MAIN-APP"
      data-inspector-name="Whiteboard app shell and route switch"
      className={isWorkspace
        ? "flex h-dvh min-h-[560px] flex-col overflow-hidden bg-color_1 text-color_4"
        : "flex min-h-screen flex-col bg-color_1 text-color_4"}
    >
      <Header
        brandName="Whiteboards"
        brandHref="/whiteboard"
        navItems={[
          { label: "All Apps", href: "/" },
          ...(isWorkspace ? [{ label: "Whiteboard Home", href: "/whiteboard" }] : []),
        ]}
      />

      <main className={isWorkspace ? "flex min-h-0 flex-1 flex-col" : "mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12"}>
        {isHome
          ? <WhiteboardHomeView />
          : <CanvasWorkspaceView mode={mode!} />}
      </main>

      {isHome && <Footer appName="Universal Whiteboard" />}
    </div>
  );
}
