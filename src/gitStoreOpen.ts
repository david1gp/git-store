import { mkdir, stat } from "node:fs/promises"
import { join } from "node:path"
import * as a from "valibot"
import { createResult, createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import { type GitStoreOptions, gitStoreOptionsSchema } from "./gitStoreOptionsSchema.js"
import { gitStoreRun } from "./gitStoreRun.js"

export async function gitStoreOpen(options: GitStoreOptions): PromiseResult<GitStore> {
  const op = "gitStoreOpen"
  const parsed = a.safeParse(gitStoreOptionsSchema, options)
  if (!parsed.success) {
    return createResultError(op, a.summarize(parsed.issues), JSON.stringify(options))
  }
  const opts = parsed.output
  const dir = opts.dir
  const branch = opts.branch
  const autoPush = opts.autoPush

  try {
    await mkdir(dir, { recursive: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return createResultError(op, `failed to create dir: ${msg}`, dir)
  }

  const gitDir = join(dir, ".git")
  let hasGit = false
  try {
    hasGit = (await stat(gitDir)).isDirectory()
  } catch {
    hasGit = false
  }

  const store: GitStore = {
    dir,
    autoPush,
    branch,
    authorName: opts.authorName,
    authorEmail: opts.authorEmail,
  }

  if (!hasGit) {
    const initR = await gitStoreRun(store, ["init", "-b", branch])
    if (!initR.success) return initR
  }

  const insideR = await gitStoreRun(store, ["rev-parse", "--is-inside-work-tree"])
  if (!insideR.success) return insideR
  if (insideR.data.trim() !== "true") {
    return createResultError(op, "not inside a git work tree", dir)
  }

  if (opts.authorName) {
    const r = await gitStoreRun(store, ["config", "user.name", opts.authorName])
    if (!r.success) return r
  }
  if (opts.authorEmail) {
    const r = await gitStoreRun(store, ["config", "user.email", opts.authorEmail])
    if (!r.success) return r
  }

  return createResult(store)
}
