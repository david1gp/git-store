import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import { gitStoreOpen } from "./gitStoreOpen.js"

const tmpRoot = Bun.env.TMPDIR ?? "/tmp"
const dirs: string[] = []

function tempDir(prefix: string): string {
  const d = mkdtempSync(join(tmpRoot, prefix))
  dirs.push(d)
  return d
}

afterEach(() => {
  while (dirs.length) {
    const d = dirs.pop()
    if (d) rmSync(d, { recursive: true, force: true })
  }
})

describe("gitStoreOpen", () => {
  test("inits a new repo and returns store", async () => {
    const dir = tempDir("git-store-open-")
    const r = await gitStoreOpen({
      dir,
      authorName: "Test",
      authorEmail: "test@example.com",
    })
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data.dir).toBe(dir)
    expect(r.data.branch).toBe("main")
    expect(r.data.autoPush).toBe(false)
    expect(await Bun.file(join(dir, ".git", "HEAD")).exists()).toBe(true)
  })

  test("opens existing repo", async () => {
    const dir = tempDir("git-store-open2-")
    const r1 = await gitStoreOpen({ dir, authorName: "T", authorEmail: "t@e.com" })
    expect(r1.success).toBe(true)
    const r2 = await gitStoreOpen({ dir, authorName: "T", authorEmail: "t@e.com" })
    expect(r2.success).toBe(true)
  })

  test("rejects empty dir", async () => {
    const r = await gitStoreOpen({ dir: "" })
    expect(r.success).toBe(false)
  })
})
