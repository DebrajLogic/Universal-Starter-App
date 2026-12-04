# Resource Hub

## Current status

This is a registered starter shell. It contains the folder structure for the future app, but no working screens, feature logic, data actions, queries, or database schemas.

## UI rule

Build the Resource Hub interface with **shadcn/ui components only**. Do not create custom replacements for shadcn primitives, and do not copy UI from the existing Content Library.

The repository does not currently include a shadcn/ui setup. Set that up before the first Resource Hub screen is built.

## Folder rules

- `views/` mirrors the visible Resource Hub navigation.
- `features/` holds independent workflows, data actions, queries, and feature-specific UI when those workflows are approved.
- `shared/` holds only types and helpers used by more than one Resource Hub feature or view.
- Mini-app code uses its own files freely. Shared project services are accessed through the approved MainApp public entry points.

## Storage

MainApp now provides a provider-independent file-storage service. Its current provider is Local JSON. Resource Hub will use that service when file workflows are designed; it does not own or select the storage provider.

## Scope

- No AI features.
- No Resource Hub data collections or schemas yet.
- The existing Content Library remains untouched and independent.
