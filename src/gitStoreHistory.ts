import { createResult, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"
import type { GitStoreCommitInfo } from "./GitStoreCommitInfo.js"
import { gitStoreRun } from "./gitStoreRun.js"

export async function gitStoreHistory(
  store: GitStore,
  relPath?: string,
  limit = 20,
): PromiseResult<GitStoreCommitInfo[]> {
  const args = ["log", `--max-count=${limit}`, "--pretty=format:%H%x1f%aI%x1f%an%x1f%s"]
  if (relPath) {
    args.push("--", relPath)
  }

  const logR = await gitStoreRun(store, args)
  if (!logR.success) {
    // empty repo has no commits — git log fails
    if (
      logR.errorMessage.includes("does not have any commits") ||
      logR.errorMessage.includes("bad revision") ||
      logR.errorMessage.includes("unknown revision") ||
      logR.errorMessage.includes("fatal: your current branch")
    ) {
      return createResult([])
    }
    return logR
  }

  const text = logR.data.trim()
  if (text === "") {
    return createResult([])
  }

  const commits: GitStoreCommitInfo[] = []
  for (const line of text.split("\n")) {
    if (!line) continue
    const parts = line.split("\x1f")
    const sha = parts[0] ?? ""
    const date = parts[1] ?? ""
    const author = parts[2] ?? ""
    const message = parts[3] ?? ""
    commits.push({ sha, date, author, message })
  }
  return createResult(commits)
}
