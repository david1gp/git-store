import * as a from "valibot"

export const gitStoreOptionsSchema = a.object({
  dir: a.pipe(a.string(), a.minLength(1)),
  autoPush: a.optional(a.boolean(), false),
  branch: a.optional(a.string(), "main"),
  authorName: a.optional(a.string()),
  authorEmail: a.optional(a.string()),
})

export type GitStoreOptions = a.InferInput<typeof gitStoreOptionsSchema>
