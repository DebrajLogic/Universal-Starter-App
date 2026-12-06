// SA-RESOURCE-HUB-APP-ENTRY
// Load one private workspace snapshot, then let the client manage local state.
import { Suspense } from "react";
import "./shared/lib/resource-hub-theme.css";
import Link from "next/link";
import { auth } from "@/MainApp/server";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { ResourceHubWorkspace } from "./views/workspace/ResourceHubWorkspace";
import { ResourceHubLoading } from "./shared/components/ResourceHubLoading";
import { getResourceHubData } from "./features/resources/resources.queries";
import styles from "./shared/lib/resource-hub.module.css";

type ResourceHubAppProps = { slug?: string[] };

export default function ResourceHubApp({ slug = [] }: ResourceHubAppProps) {
  return (
    <div className={styles.root}>
      <Suspense fallback={<ResourceHubLoading />}>
        <ResourceHubContent slug={slug} />
      </Suspense>
    </div>
  );
}

async function ResourceHubContent({ slug }: { slug: string[] }) {
  const user = await auth.getCurrentUser();

  if (!user || !auth.hasAccess(user.role, "user")) {
    return (
      <main data-component-id="SA-GATHER-SIGN-IN-GATE" className="resource-hub-theme flex min-h-svh items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-0 shadow-lg">
          <CardHeader className="items-center text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">G</div>
            <CardTitle className="mt-2 text-xl">Your ideas are waiting.</CardTitle>
            <CardDescription>Sign in to capture thoughts, research, and files in one place.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button asChild><Link href="/login">Sign in</Link></Button>
            <Button asChild variant="outline"><Link href="/register">Create an account</Link></Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const data = await getResourceHubData(user.id, slug[0] === "intake");
  return (
    <ResourceHubWorkspace
      userName={user.name}
      userEmail={user.email}
      userId={user.id}
      slug={slug}
      initialResources={data.resources}
      initialCollections={data.collections}
      initialKnowledgePages={data.knowledgePages}
      initialKnowledgePageItems={data.knowledgePageItems}
      initialIntakeSessions={data.intakeSessions}
    />
  );
}
