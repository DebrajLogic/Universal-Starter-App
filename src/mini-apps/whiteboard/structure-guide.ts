// ============================================================================
// SA-WHITEBOARD-STRUCTURE-GUIDE
// This guide keeps the whiteboard easy to grow without losing the app's shape.
// It records where screens, working features, engines, and shared tools belong.
// ============================================================================
//
// FOUNDATION
// - views/: mirrors the screens, sidebar items, and sub-tabs people can open.
// - features/: owns user-facing capabilities and their private working logic.
// - engines/: owns the lower-level systems that power those capabilities.
// - shared/: holds only pieces reused by two or more whiteboard areas.
//
// KEEP THESE TWO MAPS SEPARATE
// 1. Project structure: real folders, files, and parent-child relationships.
// 2. Canvas layout: where blocks sit on the visual board.
// Moving a block on the canvas must not silently move a project file.
// A project move must be an explicit action with a clear preview.
//
// ENGINEERING BOUNDARIES
// - The architecture model is the source of truth; the canvas only displays it.
// - Features own their UI, types, helpers, and data work.
// - Promote code to shared only after at least two areas need it.
// - Keep server-only scanning and file access away from browser components.
// - Mini-apps use MainApp's public entry for shared project capabilities.
// - Do not add empty queries.ts or actions.ts files to UI-only folders.
//
// BUILD ORDER
// 1. Spatial canvas and graph state.
// 2. Blueprint import/export and folder editing.
// 3. Architecture checks and typed connections.
// 4. Local project scanning.
// 5. Simulation, wireframe building, visual diff, and safe code generation.
//
// STACK AGREEMENT
// Use the agreed stack: Next.js App Router, TypeScript, Tailwind CSS,
// @xyflow/react, motion, Zustand, Zundo, @dagrejs/dagre, and browser localStorage.
// Do not add packages or replace storage without reviewing the trade-off first.
//
// RESPONSIVE RULE
// Every screen, panel, toolbar, dialog, and inspector must work on narrow screens.
// Keep the canvas usable on mobile without hiding essential actions.
//
// This file documents the plan. It does not register or run the mini-app.
export {};
