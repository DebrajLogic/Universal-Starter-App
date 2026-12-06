// ============================================================================
/* MINI-APP REGISTRY GENERATOR
 * Finds mini-app folders and writes compile-safe import manifests.
 * Also registers every *.schema.ts file without hand-editing shared code.
 */
// ============================================================================

import { readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const projectRoot = process.cwd();
const miniAppsRoot = join(projectRoot, 'src', 'mini-apps');
const outputFile = join(miniAppsRoot, 'registry.generated.ts');

const toIdentifier = (name) => {
  const identifier = name.replace(/[^a-zA-Z0-9_$]/g, '_');
  return /^[0-9]/.test(identifier) ? `mini_${identifier}` : identifier;
};

const entries = readdirSync(miniAppsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const folder = join(miniAppsRoot, entry.name);
    const indexFile = join(folder, 'index.tsx');
    const legacyAppFile = join(folder, 'app.tsx');

    if (existsSync(indexFile)) {
      return {
        name: entry.name,
        routeNames: [...new Set([entry.name, entry.name.replace(/-/g, '_')])],
        file: './' + relative(miniAppsRoot, indexFile).split(sep).join('/').replace(/\.tsx$/, ''),
      };
    }

    if (existsSync(legacyAppFile)) {
      return {
        name: entry.name,
        routeNames: [entry.name],
        file: './' + relative(miniAppsRoot, legacyAppFile).split(sep).join('/').replace(/\.tsx$/, ''),
      };
    }

    return null;
  })
  .filter(Boolean)
  .sort((a, b) => a.name.localeCompare(b.name));

const imports = entries.map((entry, index) => {
  const identifier = `MiniApp_${toIdentifier(entry.name)}_${index}`;
  return {
    identifier,
    statement: `import ${identifier} from '${entry.file}';`,
    routeNames: entry.routeNames,
  };
});

const registryEntries = imports.flatMap((item) =>
  item.routeNames.map((routeName) => `  '${routeName}': ${item.identifier},`)
);

const layoutEntries = entries.flatMap((entry, index) => {
  const layoutFile = join(miniAppsRoot, entry.name, 'layout.tsx');
  if (!existsSync(layoutFile)) return [];

  const identifier = `MiniAppLayout_${toIdentifier(entry.name)}_${index}`;
  const file = './' + relative(miniAppsRoot, layoutFile)
    .split(sep).join('/').replace(/\\.tsx$/, '');

  return [{
    name: entry.name,
    identifier,
    statement: `import ${identifier} from '${file}';`,
  }];
});

const source = [
  '// AUTO-GENERATED FILE. DO NOT EDIT BY HAND.',
  '// Recreated by scripts/generate-mini-app-registry.mjs before dev and build.',
  "import type { ComponentType, ReactNode } from 'react';",
  ...imports.map((item) => item.statement),
  ...layoutEntries.map((item) => item.statement),
  '',
  'export const MINI_APP_REGISTRY: Record<string, ComponentType<{ slug?: string[] }>> = {',
  ...registryEntries,
  '};',
  '',
  'export const MINI_APP_LAYOUT_REGISTRY: Record<string, ComponentType<{ children: ReactNode }>> = {',
  ...layoutEntries.map((item) => `  '${item.name}': ${item.identifier},`),
  '};',
  '',
].join('\n');

writeFileSync(outputFile, source);

function findSchemaFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(folder, entry.name);
    if (entry.isDirectory()) return findSchemaFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.schema.ts') ? [fullPath] : [];
  });
}

const schemaFiles = entries.flatMap((entry) =>
  findSchemaFiles(join(miniAppsRoot, entry.name))
).sort();

const schemaImports = schemaFiles.map((file, index) => {
  const identifier = `MiniAppSchema_${index}`;
  const importPath = './' + relative(miniAppsRoot, file).split(sep).join('/').replace(/\.ts$/, '');
  return { identifier, statement: `import ${identifier} from '${importPath}';` };
});

const validationSource = [
  '// AUTO-GENERATED FILE. DO NOT EDIT BY HAND.',
  '// Add a *.schema.ts file inside a mini-app to register it automatically.',
  ...schemaImports.map((item) => item.statement),
  '',
  'export const MINI_APP_VALIDATION_SCHEMAS = [',
  ...schemaImports.map((item) => `  ${item.identifier},`),
  '] as const;',
  '',
].join('\n');

writeFileSync(join(miniAppsRoot, 'validation.generated.ts'), validationSource);
console.log(`Mini-app registry generated: ${entries.length} app folder(s), ${schemaFiles.length} validation schema(s).`);
