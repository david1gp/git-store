import { createResult, createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"

export async function gitStoreRun(store: GitStore, args: string[]): PromiseResult<string> {
  const op = "gitStoreRun"
  try {
    const proc = Bun.spawn(["git", ...args], {
      cwd: store.dir,
      stdout: "pipe",
      stderr: "pipe",
    })
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ])
    if (exitCode !== 0) {
      return createResultError(op, (stderr || stdout).trim() || `git exited ${exitCode}`, args.join(" "))
    }
    return createResult(stdout)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return createResultError(op, msg, args.join(" "))
  }
}
