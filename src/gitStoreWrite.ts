import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import { gitStoreCommit } from "./gitStoreCommit.js"
import { gitStorePathIsSafe } from "./gitStorePathIsSafe.js"
import { gitStoreRun } from "./gitStoreRun.js"

export async function gitStoreWrite(
  store: GitStore,
  relPath: string,
  data: unknown,
  message: string,
): PromiseResult<string> {
  const op = "gitStoreWrite"
  const pathR = gitStorePathIsSafe(relPath)
  if (!pathR.success) return pathR

  const abs = join(store.dir, relPath)
  try {
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, `${JSON.stringify(data, null, 2)}\n`, "utf8")
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return createResultError(op, msg, relPath)
  }

  const addR = await gitStoreRun(store, ["add", "--", relPath])
  if (!addR.success) return addR

  return gitStoreCommit(store, message)
}
