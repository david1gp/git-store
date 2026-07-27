import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import { gitStoreList } from "./gitStoreList.js"
import { gitStoreOpen } from "./gitStoreOpen.js"
import { gitStoreWrite } from "./gitStoreWrite.js"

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

async function openStore() {
  const dir = tempDir("git-store-list-")
  const r = await gitStoreOpen({
    dir,
    authorName: "Test",
    authorEmail: "test@example.com",
  })
  if (!r.success) throw new Error(r.errorMessage)
  return r.data
}

describe("gitStoreList", () => {
  test("lists json files sorted", async () => {
    const store = await openStore()
    await gitStoreWrite(store, "b.json", {}, "b")
    await gitStoreWrite(store, "a/c.json", {}, "c")
    await gitStoreWrite(store, "a.json", {}, "a")
    const r = await gitStoreList(store)
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data).toEqual(["a.json", "a/c.json", "b.json"])
  })

  test("subDir and missing subDir", async () => {
    const store = await openStore()
    await gitStoreWrite(store, "sub/x.json", { v: 1 }, "x")
    const r = await gitStoreList(store, "sub")
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data).toEqual(["sub/x.json"])
    const empty = await gitStoreList(store, "nope")
    expect(empty.success).toBe(true)
    if (!empty.success) return
    expect(empty.data).toEqual([])
  })
})
