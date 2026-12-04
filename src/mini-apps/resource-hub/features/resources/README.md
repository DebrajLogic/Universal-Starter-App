# Resources feature

Owns link, note, and file capture.

- `resource.schema.ts` validates saved resource records.
- `resources.queries.ts` loads one account's workspace snapshot.
- `resources.actions.ts` protects create, edit, move, favorite, and delete actions.
- `components/ResourceEditorDialog.tsx` captures resource details.
- File bytes stay in MainApp storage; this feature saves only file metadata and IDs.
