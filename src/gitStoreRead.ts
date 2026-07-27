import { readFile } from "node:fs/promises"
import { join } from "node:path"
import * as a from "valibot"
import { createResult, createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import { gitStorePathIsSafe } from "./gitStorePathIsSafe.js"

export async function gitStoreRead<T>(store: GitStore, relPath: string, schema: a.GenericSchema<T>): PromiseResult<T> {
  const op = "gitStoreRead"
  const pathR = gitStorePathIsSafe(relPath)
  if (!pathR.success) return pathR

  const abs = join(store.dir, relPath)
  let raw: string
  try {
    raw = await readFile(abs, "utf8")
  } catch {
    return createResultError(op, `not found: ${relPath}`, relPath)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return createResultError(op, `invalid JSON: ${msg}`, relPath)
  }

  const result = a.safeParse(schema, parsed)
  if (!result.success) {
    return createResultError(op, a.summarize(result.issues), JSON.stringify(parsed))
  }
  return createResult(result.output)
}
