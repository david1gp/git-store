import { createResult, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import { gitStoreRun } from "./gitStoreRun.js"

export async function gitStoreCommit(store: GitStore, message: string): PromiseResult<string> {
  const statusR = await gitStoreRun(store, ["status", "--porcelain"])
  if (!statusR.success) return statusR
  if (statusR.data.trim() === "") {
    return createResult("")
  }

  const commitR = await gitStoreRun(store, ["commit", "-m", message])
  if (!commitR.success) return commitR

  const shaR = await gitStoreRun(store, ["rev-parse", "HEAD"])
  if (!shaR.success) return shaR
  const sha = shaR.data.trim()

  if (store.autoPush) {
    const pushR = await gitStoreRun(store, ["push", "origin", store.branch])
    if (!pushR.success) return pushR
  }

  return createResult(sha)
}
