import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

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

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  contentLibraryArchitecture,
  // Keep generated output out of lint so checks focus on source files.
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
