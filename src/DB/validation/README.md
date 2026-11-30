# Database validation

Every database write passes through Zod before it reaches a provider.

## Add a schema

Create a file ending in `.schema.ts` anywhere inside the mini-app folder.

Export one default `CollectionSchema`:

```ts
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const articleSchema: CollectionSchema = {
  collection: "blog_articles",
  insert: z.object({
    title: z.string().trim().min(1),
    body: z.string().trim().min(1),
  }),
  update: z.object({
    title: z.string().trim().min(1).optional(),
    body: z.string().trim().min(1).optional(),
  }),
  record: z.object({
    id: z.string().min(1),
    title: z.string().trim().min(1),
    body: z.string().trim().min(1),
    created_at: z.string().optional(),
  }),
};

export default articleSchema;
```

The registry generator finds the file and adds it to the generated validation registry. No shared validator changes are needed.

- `insert` checks new records.
- `update` checks changed fields and the complete saved record.
- `record` checks migration and ID-preserving upsert records.

Collections without a registered schema reject writes. Reads and deletes do not need a record schema.
