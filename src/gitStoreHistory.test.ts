import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import { gitStoreHistory } from "./gitStoreHistory.js"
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
  const dir = tempDir("git-store-hist-")
  const r = await gitStoreOpen({
    dir,
    authorName: "Test",
    authorEmail: "test@example.com",
  })
  if (!r.success) throw new Error(r.errorMessage)
  return r.data
}

describe("gitStoreHistory", () => {
  test("empty repo returns []", async () => {
    const store = await openStore()
    const r = await gitStoreHistory(store)
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data).toEqual([])
  })

  test("returns commits for file", async () => {
    const store = await openStore()
    await gitStoreWrite(store, "h.json", { v: 1 }, "one")
    await gitStoreWrite(store, "h.json", { v: 2 }, "two")
    await gitStoreWrite(store, "other.json", {}, "other")
    const r = await gitStoreHistory(store, "h.json")
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data.length).toBe(2)
    expect(r.data[0]?.message).toBe("two")
    expect(r.data[1]?.message).toBe("one")
    expect(r.data[0]?.author).toBe("Test")
    expect(r.data[0]?.sha.length).toBeGreaterThan(0)
  })
})
