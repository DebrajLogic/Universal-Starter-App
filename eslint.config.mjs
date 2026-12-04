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
    },
  },
  create(context) {
    let isClientComponent = false;

    function isQuerySource(source) {
      return /\.queries(?:\.[cm]?[jt]sx?)?$/.test(source);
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

    function reportQueryImport(node, source) {
      if (isClientComponent && source && isQuerySource(source)) {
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
          reportQueryImport(node, node.source.value);
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source && !isTypeOnlyExport(node)) {
          reportQueryImport(node, node.source.value);
        }
      },
      ExportAllDeclaration(node) {
        if (node.source && node.exportKind !== "type") {
          reportQueryImport(node, node.source.value);
        }
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") {
          reportQueryImport(node, node.source.value);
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
        type: "mainapp-public",
        pattern: "src/MainApp",
        partialMatch: false,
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
              to: {
                element: {
                  types: [
                    "cl-app",
                    "cl-view",
                    "cl-feature",
                    "cl-shared",
                    "mainapp-public",
                  ],
                },
              },
            },
          },
          {
            from: { element: { type: "cl-view" } },
            allow: {
              to: {
                element: {
                  types: [
                    "cl-view",
                    "cl-feature",
                    "cl-shared",
                    "mainapp-public",
                  ],
                },
              },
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
              to: {
                element: {
                  types: ["cl-shared", "mainapp-public"],
                },
              },
            },
          },
          {
            from: { element: { type: "cl-shared" } },
            allow: {
              to: {
                element: {
                  types: ["cl-shared", "mainapp-public"],
                },
              },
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
