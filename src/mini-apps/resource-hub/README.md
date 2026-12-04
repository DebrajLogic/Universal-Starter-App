# Resource Hub

Gather is a private space for links, notes, and uploaded files.

## What works

- Overview with workspace counts and recent saves
- Inbox for new resources
- Library for sorted resources
- Collections for grouping resources
- Notes, Favorites, and Trash views
- Search across titles, descriptions, links, note text, and tags
- Full-page intake engine with separate, auto-saved writing sessions
- Capture paragraphs, list items, code, pasted images, and selected text into collections or Knowledge Pages
- Resize pasted images without leaving the writing space
- Keep each original intake session unchanged when a block is captured
- Dark-first Gather theme with a saved light/dark choice
- Add and edit links, notes, and files
- Move resources between Inbox, Library, and Trash
- Restore or permanently delete trashed resources

## UI

The interface uses app-local shadcn/ui components. The design tokens are scoped to
this mini-app, so its light workspace does not change other app themes.

## Data and storage

- Resource details use the `resource_hub_resources` collection.
- Collection details use the `resource_hub_collections` collection.
- Intake sessions use the `resource_hub_intake_sessions` collection.
- Captured blocks remain normal resources and keep their source session and block IDs.
- Both collections use the `resource_hub_` mini-app prefix.
- File bytes use MainApp's provider-independent storage service.
- Local JSON is the current storage provider. Uploaded files are limited to 20 MB.
- Every read and write is scoped to the signed-in account.
- Account cleanup removes saved files, resources, and collections.

## Architecture

- `views/` mirrors the visible navigation.
- `features/` owns resource and collection workflows.
- `shared/` contains reusable UI, types, and small helpers.
- Mini-app code uses its own files and MainApp's public server entry point.
- Content Library remains separate and unchanged.
