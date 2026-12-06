import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";
import path from "node:path";

// Keep database reads on the server, where they can safely access private data.
const contentLibraryClientServerGuard = {
  meta: {
    type: "problem",
    docs: {
      description: "Keep Content Library database queries out of client components",
    },
    schema: [],
    messages: {
      queryImport:
        "Client components may only use type-only imports from query files. " +
        "Load the data in a server component and pass it as props.",
      serverEntry:
        "Client components cannot import the server-only @/MainApp/server entry point.",
    },
  },
  create(context) {
    let isClientComponent = false;

    function isQuerySource(source) {
      return /\.queries(?:\.[cm]?[jt]sx?)?$/.test(source);
    }

    function isServerEntrySource(source) {
      return /(?:^|\/)MainApp\/server(?:$|\/)/.test(source);
    }

    function isTypeOnlyImport(node) {
      return node.importKind === "type" ||
        (node.specifiers.length > 0 &&
          node.specifiers.every((specifier) => specifier.importKind === "type"));
    }

    function isTypeOnlyExport(node) {
      return node.exportKind === "type" ||
        (node.specifiers?.length > 0 &&
          node.specifiers.every((specifier) => specifier.exportKind === "type"));
    }

    function reportRestrictedImport(node, source) {
      if (!isClientComponent || !source) return;

      if (isServerEntrySource(source)) {
        context.report({ node, messageId: "serverEntry" });
        return;
      }

      if (isQuerySource(source)) {
        context.report({ node, messageId: "queryImport" });
      }
    }

    return {
      Program(node) {
        isClientComponent = node.body.some(
          (statement) =>
            statement.type === "ExpressionStatement" &&
            statement.directive === "use client",
        );
      },
      ImportDeclaration(node) {
        if (!isTypeOnlyImport(node)) {
          reportRestrictedImport(node, node.source.value);
        } else if (isServerEntrySource(node.source.value)) {
          reportRestrictedImport(node, node.source.value);
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source && !isTypeOnlyExport(node)) {
          reportRestrictedImport(node, node.source.value);
        } else if (node.source && isServerEntrySource(node.source.value)) {
          reportRestrictedImport(node, node.source.value);
        }
      },
      ExportAllDeclaration(node) {
        if (node.source && node.exportKind !== "type") {
          reportRestrictedImport(node, node.source.value);
        } else if (node.source && isServerEntrySource(node.source.value)) {
          reportRestrictedImport(node, node.source.value);
        }
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") {
          reportRestrictedImport(node, node.source.value);
        }
      },
    };
  },
};

const contentLibraryArchitecture = {
  files: ["src/mini-apps/content-library/**/*.{js,jsx,ts,tsx}"],
  plugins: {
    boundaries,
    "content-library-architecture": {
      rules: {
        "no-client-query-imports": contentLibraryClientServerGuard,
      },
    },
  },
  settings: {
    "boundaries/elements": [
      {
        type: "cl-view",
        pattern: "src/mini-apps/content-library/views/*",
        partialMatch: false,
        capture: ["view"],
      },
      {
        type: "cl-feature",
        pattern: "src/mini-apps/content-library/features/*",
        partialMatch: false,
        capture: ["feature"],
      },
      {
        type: "cl-shared",
        pattern: "src/mini-apps/content-library/shared",
        partialMatch: false,
      },
      {
        type: "cl-app",
        pattern: "src/mini-apps/content-library",
        partialMatch: false,
      },
      {
        type: "mainapp-internal",
        pattern: "src/MainApp",
        partialMatch: false,
      },
    ],
    "boundaries/files": [
      {
        pattern: "src/MainApp/index.ts",
        category: "mainapp-public-client",
      },
      {
        pattern: "src/MainApp/server.ts",
        category: "mainapp-public-server",
      },
    ],
  },
  rules: {
    ...boundaries.configs.recommended.rules,
    "boundaries/no-unknown-files": "error",
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        checkAllOrigins: true,
        checkUnknownLocals: true,
        checkInternals: true,
        policies: [
          {
            from: {
              element: {
                types: ["cl-view", "cl-feature", "cl-shared", "cl-app"],
              },
            },
            allow: {
              to: {
                module: {
                  origin: ["external", "core"],
                },
              },
            },
          },
          {
            from: { element: { type: "cl-app" } },
            allow: {
              to: [
                {
                  element: {
                    types: ["cl-app", "cl-view", "cl-feature", "cl-shared"],
                  },
                },
                {
                  file: {
                    categories: [
                      "mainapp-public-client",
                      "mainapp-public-server",
                    ],
                  },
                },
              ],
            },
          },
          {
            from: { element: { type: "cl-view" } },
            allow: {
              to: [
                {
                  element: {
                    types: ["cl-view", "cl-feature", "cl-shared"],
                  },
                },
                {
                  file: {
                    categories: [
                      "mainapp-public-client",
                      "mainapp-public-server",
                    ],
                  },
                },
              ],
            },
          },
          {
            from: { element: { type: "cl-feature" } },
            allow: {
              to: {
                element: {
                  type: "cl-feature",
                  captured: {
                    feature: "{{ from.element.captured.feature }}",
                  },
                },
              },
            },
          },
          {
            from: { element: { type: "cl-feature" } },
            allow: {
              to: [
                { element: { type: "cl-shared" } },
                {
                  file: {
                    categories: [
                      "mainapp-public-client",
                      "mainapp-public-server",
                    ],
                  },
                },
              ],
            },
          },
          {
            from: { element: { type: "cl-shared" } },
            allow: {
              to: [
                { element: { type: "cl-shared" } },
                {
                  file: {
                    categories: [
                      "mainapp-public-client",
                      "mainapp-public-server",
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    ],
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: [
              "@/AUTH",
              "@/AUTH/**",
              "@/DB",
              "@/DB/**",
              "@/shared",
              "@/shared/**",
            ],
            message:
              "Use the public @/MainApp entry point instead of project internals.",
          },
          {
            group: ["@/MainApp/**", "!@/MainApp/server"],
            message:
              "Use only @/MainApp or the server-only @/MainApp/server entry point.",
          },
        ],
      },
    ],
    "content-library-architecture/no-client-query-imports": "error",
  },
};

const miniAppArchitectureRule = {
  meta: {
    type: "problem",
    docs: {
      description: "Enforce the same views, features, and shared boundaries in every mini-app",
    },
    schema: [],
    messages: {
      outsideApp:
        "A mini-app can only import its own files or the public @/MainApp entry points.",
      privateMainApp:
        "Import project capabilities through @/MainApp or @/MainApp/server, never MainApp internals.",
      featureBoundary:
        "A feature can import only its own feature folder and its mini-app's /shared folder.",
      sharedBoundary:
        "A shared file can import only its mini-app's /shared folder.",
      viewBoundary:
        "A view can import only its mini-app's /views, /features, and /shared folders.",
      serverClient:
        "Client components cannot import the server-only @/MainApp/server entry point.",
    },
  },
  create(context) {
    const filePath = path.relative(process.cwd(), context.filename)
      .split(path.sep)
      .join("/");
    const match = filePath.match(/^src\/mini-apps\/([^/]+)\/(.+)$/);

    if (!match) return {};

    const appName = match[1];
    const fileInsideApp = match[2];
    const currentSegments = fileInsideApp.split("/");
    const currentLayer = currentSegments[0];
    const currentFeature = currentLayer === "features"
      ? currentSegments[1]
      : null;
    // Whiteboard's canvas engines form one tightly coupled state machine.
    // Keep them grouped until that engine is split into stable public contracts.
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
    const currentFeatureGroup = featureGroup(currentFeature);
    const isClientComponent = context.sourceCode.ast.body.some(
      (statement) =>
        statement.type === "ExpressionStatement" &&
        statement.directive === "use client",
    );
    const appRoot = `src/mini-apps/${appName}/`;

    function report(node, messageId) {
      context.report({ node, messageId });
    }

    function checkTargetLayer(node, targetSegments) {
      const targetLayer = targetSegments[0];
      const isMiniAppShadcnKit =
        targetLayer === "components" && targetSegments[1] === "ui";

      // Keep the mini-app's generated shadcn primitives as its shared UI kit.
      if (isMiniAppShadcnKit) return;

      if (currentLayer === "features") {
        const isSameFeature =
          targetLayer === "features" &&
          featureGroup(targetSegments[1]) === currentFeatureGroup;
        if (targetLayer !== "shared" && !isSameFeature) {
          report(node, "featureBoundary");
        }
        return;
      }

      if (currentLayer === "shared") {
        if (targetLayer !== "shared") report(node, "sharedBoundary");
        return;
      }

      if (currentLayer === "views") {
        if (!["views", "features", "shared"].includes(targetLayer)) {
          report(node, "viewBoundary");
        }
      }
    }

    function checkImport(node, source, isTypeOnly = false) {
      if (typeof source !== "string") return;

      if (source === "@/MainApp") return;

      if (source === "@/MainApp/server") {
        if (isClientComponent && !isTypeOnly) report(node, "serverClient");
        return;
      }

      if (source.startsWith("@/MainApp/")) {
        report(node, "privateMainApp");
        return;
      }

      if (source.startsWith("@/mini-apps/")) {
        const target = source.slice("@/mini-apps/".length).split("/");
        if (target[0] !== appName) {
          report(node, "outsideApp");
          return;
        }
        checkTargetLayer(node, target.slice(1));
        return;
      }

      if (source.startsWith("@/")) {
        report(node, "outsideApp");
        return;
      }

      if (!source.startsWith(".")) return;

      const absoluteTarget = path.resolve(
        path.dirname(path.join(process.cwd(), filePath)),
        source,
      );
      const targetPath = path.relative(process.cwd(), absoluteTarget)
        .split(path.sep)
        .join("/");

      if (!targetPath.startsWith(appRoot)) {
        report(node, "outsideApp");
        return;
      }

      checkTargetLayer(node, targetPath.slice(appRoot.length).split("/"));
    }

    return {
      ImportDeclaration(node) {
        checkImport(
          node,
          node.source.value,
          node.importKind === "type" ||
            (node.specifiers.length > 0 &&
              node.specifiers.every(
                (specifier) => specifier.importKind === "type",
              )),
        );
      },
      ExportNamedDeclaration(node) {
        if (node.source) {
          checkImport(node, node.source.value, node.exportKind === "type");
        }
      },
      ExportAllDeclaration(node) {
        if (node.source) checkImport(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") {
          checkImport(node, node.source.value);
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "require" &&
          node.arguments[0]?.type === "Literal"
        ) {
          checkImport(node, node.arguments[0].value);
        }
      },
    };
  },
};

const miniAppArchitecture = {
  files: ["src/mini-apps/**/*.{js,jsx,ts,tsx}"],
  plugins: {
    "mini-app-architecture": {
      rules: {
        "no-invalid-imports": miniAppArchitectureRule,
      },
    },
  },
  rules: {
    "mini-app-architecture/no-invalid-imports": "error",
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  contentLibraryArchitecture,
  miniAppArchitecture,
  // Keep generated output out of lint so checks focus on source files.
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
