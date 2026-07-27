import { access } from "node:fs/promises"
import { join } from "node:path"
import { createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import { gitStoreCommit } from "./gitStoreCommit.js"
import { gitStorePathIsSafe } from "./gitStorePathIsSafe.js"
import { gitStoreRun } from "./gitStoreRun.js"

export async function gitStoreDelete(store: GitStore, relPath: string, message: string): PromiseResult<string> {
  const op = "gitStoreDelete"
  const pathR = gitStorePathIsSafe(relPath)
  if (!pathR.success) return pathR

  const abs = join(store.dir, relPath)
  try {
    await access(abs)
  } catch {
    return createResultError(op, `not found: ${relPath}`, relPath)
  }

  const rmR = await gitStoreRun(store, ["rm", "-f", "--", relPath])
  if (!rmR.success) return rmR

  return gitStoreCommit(store, message)
}
