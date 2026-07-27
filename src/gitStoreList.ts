import type { Dirent } from "node:fs"
import { readdir, stat } from "node:fs/promises"
import { join, relative, sep } from "node:path"
import { createResult, createResultError, type PromiseResult } from "#result"
import type { GitStore } from "./GitStore.js"

export async function gitStoreList(store: GitStore, subDir?: string): PromiseResult<string[]> {
  const op = "gitStoreList"
  const root = subDir ? join(store.dir, subDir) : store.dir

  try {
    const s = await stat(root)
    if (!s.isDirectory()) {
      return createResult([])
    }
  } catch {
    return createResult([])
  }

  const out: string[] = []

  async function walk(dir: string): Promise<void> {
    let entries: Dirent[]
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      throw new Error(msg)
    }
    for (const entry of entries) {
      if (entry.name === ".git") continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(full)
      } else if (entry.isFile() && entry.name.endsWith(".json")) {
        const rel = relative(store.dir, full).split(sep).join("/")
        out.push(rel)
      }
    }
  }

  try {
    await walk(root)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return createResultError(op, msg, subDir ?? ".")
  }

  out.sort()
  return createResult(out)
}
