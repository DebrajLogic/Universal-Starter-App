import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = (file) => readFileSync(path.join(repoRoot, file), "utf8");

function walk(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(folder, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return /\.(?:ts|tsx|js|jsx)$/.test(entry.name) ? [fullPath] : [];
  });
}

function resolveRelative(file, request) {
  return path.resolve(path.dirname(file), request);
}

function importRequests(code) {
  const requests = [];
  const pattern =
    /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["']([^"']+)["']/g;
  const typeOnly = new Set(
    [
      ...code.matchAll(
        /\bimport\s+type\s+[\s\S]*?\sfrom\s*["']([^"']+)["']/g,
      ),
      ...code.matchAll(
        /\bimport\s+\{\s*type\s+[^}]+\}\s*from\s*["']([^"']+)["']/g,
      ),
    ].map((match) => match[1]),
  );

  for (const match of code.matchAll(pattern)) {
    requests.push({
      source: match[1],
      isTypeOnly: typeOnly.has(match[1]),
    });
  }

  return requests;
}

function checkLayer(appName, fromLayer, fromFeature, targetSegments) {
  const targetLayer = targetSegments[0];
  const localUiKit =
    targetLayer === "components" && targetSegments[1] === "ui";

  if (localUiKit) return null;

  if (fromLayer === "features") {
    const featureGroup = (name) => {
      if (appName === "whiteboard") return "whiteboard-core";
      if (
        appName === "content-library" &&
        ["content", "content-editor"].includes(name)
      ) {
        return "content-editor";
      }
      return name;
    };
    const sameFeature =
      targetLayer === "features" &&
      featureGroup(targetSegments[1]) === featureGroup(fromFeature);
    return targetLayer === "shared" || sameFeature
      ? null
      : "Features may import only their own feature folder and /shared.";
  }

  if (fromLayer === "shared") {
    return targetLayer === "shared"
      ? null
      : "Shared code may import only its own /shared folder.";
  }

  if (fromLayer === "views") {
    return ["views", "features", "shared"].includes(targetLayer)
      ? null
      : "Views may import only /views, /features, and /shared.";
  }

  return null;
}

function verifyMiniAppImports() {
  const miniAppsRoot = path.join(repoRoot, "src", "mini-apps");
  const violations = [];

  for (const appEntry of readdirSync(miniAppsRoot, { withFileTypes: true })) {
    if (!appEntry.isDirectory()) continue;

    const appName = appEntry.name;
    const appRoot = `src/mini-apps/${appName}/`;
    const files = walk(path.join(miniAppsRoot, appName));

    for (const absoluteFile of files) {
      const relativeFile = path.relative(repoRoot, absoluteFile)
        .split(path.sep)
        .join("/");
      const insideApp = relativeFile.slice(appRoot.length);
      const segments = insideApp.split("/");
      const fromLayer = segments[0];
      const fromFeature =
        fromLayer === "features" ? segments[1] : null;
      const code = readFileSync(absoluteFile, "utf8");
      const isClient = /^\s*["']use client["'];/m.test(code);

      for (const { source: request, isTypeOnly } of importRequests(code)) {
        if (request === "@/MainApp") continue;

        if (request === "@/MainApp/server") {
          if (isClient && !isTypeOnly) {
            violations.push(`${relativeFile}: client file imports MainApp server entry`);
          }
          continue;
        }

        if (request.startsWith("@/MainApp/")) {
          violations.push(`${relativeFile}: private MainApp import ${request}`);
          continue;
        }

        let targetSegments;

        if (request.startsWith("@/mini-apps/")) {
          const parts = request.slice("@/mini-apps/".length).split("/");
          if (parts[0] !== appName) {
            violations.push(`${relativeFile}: imports another mini-app: ${request}`);
            continue;
          }
          targetSegments = parts.slice(1);
        } else if (request.startsWith("@/")) {
          violations.push(`${relativeFile}: private project import ${request}`);
          continue;
        } else if (request.startsWith(".")) {
          const resolved = resolveRelative(absoluteFile, request);
          const targetPath = path.relative(repoRoot, resolved)
            .split(path.sep)
            .join("/");

          if (!targetPath.startsWith(appRoot)) {
            violations.push(`${relativeFile}: import leaves its mini-app: ${request}`);
            continue;
          }

          targetSegments = targetPath.slice(appRoot.length).split("/");
        } else {
          continue;
        }

        const boundaryError = checkLayer(
          appName,
          fromLayer,
          fromFeature,
          targetSegments,
        );

        if (boundaryError) {
          violations.push(`${relativeFile}: ${request} — ${boundaryError}`);
        }
      }
    }
  }

  return violations;
}

test("mini-app imports stay inside the app and follow views/features/shared rules", () => {
  const violations = verifyMiniAppImports();
  assert.deepEqual(violations, [], violations.join("\n"));
});

test("account deletion checks expiry and runs app cleanup before removing the user", () => {
  const auth = source("src/MainApp/data/local-auth.ts");
  assert.match(auth, /runAccountCleanups\(safeUser\(storedUser\)\)/);
  assert.match(auth, /Date\.parse\(item\.expires_at\) > now/);
  assert.match(auth, /await runAccountCleanups/);
});

test("checkout writes stock, order, and cart changes through one atomic call", () => {
  const checkout = source(
    "src/mini-apps/ecommerce/features/checkout/checkout.actions.ts",
  );
  assert.match(checkout, /kind: "decrement"/);
  assert.match(checkout, /kind: "insert"/);
  assert.match(checkout, /kind: "delete"/);
  assert.match(checkout, /await db\.runAtomic\(operations\)/);
  assert.doesNotMatch(checkout, /db\.update\("ecom_products"/);
});

test("Local JSON and Appwrite support atomic checkout; MongoDB stays unchanged", () => {
  const localDb = source("src/MainApp/data/local-db.ts");
  const appwrite = source("src/DB/db/db_services/db_appwrite.ts");
  const mongo = source("src/DB/db/db_services/db_mongodb.ts");

  assert.match(localDb, /runAtomicOperations/);
  assert.match(appwrite, /runAtomicAppwriteOperations/);
  assert.match(appwrite, /operations\.length > 100/);
  assert.doesNotMatch(mongo, /runAtomic/);
});

test("database request history appends events and keeps the dashboard reader", () => {
  const tracker = source("src/MainApp/adapters/db/usage-tracker.ts");
  assert.match(tracker, /appendFile\(/);
  assert.match(tracker, /MAX_SAVED_EVENTS/);
  assert.match(tracker, /getUsageData/);
  assert.match(tracker, /readEventLog/);
});

test("provider settings resolve global and mini-app values in one read", () => {
  const settings = source("src/MainApp/data/provider-settings.ts");
  const server = source("src/MainApp/server.ts");
  assert.match(settings, /getResolved:/);
  assert.match(server, /providerSettings\.getResolved\(/);
  assert.doesNotMatch(server, /providerSettings\.getMiniApp\(/);
});

test("Resource Hub workspace orchestration lives under views", () => {
  assert.ok(
    existsSync(
      path.join(
        repoRoot,
        "src/mini-apps/resource-hub/views/workspace/ResourceHubWorkspace.tsx",
      ),
    ),
  );
  assert.ok(
    !existsSync(
      path.join(
        repoRoot,
        "src/mini-apps/resource-hub/shared/components/ResourceHubClient.tsx",
      ),
    ),
  );
});

test("dynamic mini-app and Control Center routes have loading and error states", () => {
  const segmentRoot = "src/app/[mini_app]";
  const routeRoot = "src/app/[mini_app]/[[...slug]]";
  const controlRoot = "src/app/control-center/apps/[appId]";

  for (const root of [segmentRoot, routeRoot, controlRoot]) {
    assert.ok(existsSync(path.join(repoRoot, root, "loading.tsx")));
    assert.ok(existsSync(path.join(repoRoot, root, "error.tsx")));
  }
});


test("Local JSON reads use atomic file snapshots without the write queue", () => {
  const localDb = source("src/MainApp/data/local-db.ts");
  assert.match(localDb, /readDatabaseSnapshot/);
  assert.match(localDb, /rename\(/);
});

test("atomic checkout updates the storage baseline in one batch", () => {
  const tracker = source("src/MainApp/adapters/db/usage-tracker.ts");
  const server = source("src/MainApp/server.ts");
  assert.match(tracker, /trackRecordChanges/);
  assert.match(server, /trackRecordChanges\(resolved\.provider, changes\)/);
});

test("Resource Hub reads large collections in pages", () => {
  const query = source(
    "src/mini-apps/resource-hub/views/workspace/resources.queries.ts",
  );
  assert.match(query, /RESOURCE_HUB_PAGE_SIZE/);
  assert.match(query, /db\.getPage/);
  assert.match(query, /Promise\.all/);
});

test("MainApp loads optional mini-app layouts without importing Ecommerce internals", () => {
  const hostLayout = source("src/app/[mini_app]/layout.tsx");
  const registry = source("src/mini-apps/registry.generated.ts");
  const generator = source("scripts/generate-mini-app-registry.mjs");
  assert.match(hostLayout, /getMiniAppLayout/);
  assert.doesNotMatch(hostLayout, /EcommerceStateProvider|ecommerce\/features/);
  assert.match(registry, /MINI_APP_LAYOUT_REGISTRY/);
  assert.match(generator, /MINI_APP_LAYOUT_REGISTRY/);
});

test("Whiteboard styles load from the Whiteboard entry, not the generic router", () => {
  const hostPage = source("src/app/[mini_app]/[[...slug]]/page.tsx");
  const whiteboard = source("src/mini-apps/whiteboard/index.tsx");
  assert.doesNotMatch(hostPage, /whiteboard\.css/);
  assert.match(whiteboard, /whiteboard\.css/);
});

test("Guitar playback cleans up keyboard listeners and delayed notes", () => {
  const playground = source(
    "src/mini-apps/guitar-simulator/views/playground/GuitarPlaygroundView.tsx",
  );
  assert.match(playground, /\[togglePlayback\]/);
  assert.match(playground, /pendingTimersRef/);
  assert.match(playground, /clearTimeout/);
  assert.match(playground, /\[isPlaying, tempo, playFrequency\]/);
});
