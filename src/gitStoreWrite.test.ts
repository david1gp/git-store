import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import * as a from "valibot"
import { gitStoreOpen } from "./gitStoreOpen.js"
import { gitStoreRead } from "./gitStoreRead.js"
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
  const dir = tempDir("git-store-write-")
  const r = await gitStoreOpen({
    dir,
    authorName: "Test",
    authorEmail: "test@example.com",
  })
  if (!r.success) throw new Error(r.errorMessage)
  return r.data
}

describe("gitStoreWrite", () => {
  test("write+read roundtrip", async () => {
    const store = await openStore()
    const w = await gitStoreWrite(store, "foo.json", { n: 1 }, "add foo")
    expect(w.success).toBe(true)
    if (!w.success) return
    expect(w.data.length).toBeGreaterThan(0)

    const schema = a.object({ n: a.number() })
    const r = await gitStoreRead(store, "foo.json", schema)
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data).toEqual({ n: 1 })
  })

  test("rejects path traversal", async () => {
    const store = await openStore()
    const r = await gitStoreWrite(store, "../evil.json", { x: 1 }, "evil")
    expect(r.success).toBe(false)
  })

  test("commit when nothing changed returns empty string", async () => {
    const store = await openStore()
    const w1 = await gitStoreWrite(store, "a.json", { v: 1 }, "first")
    expect(w1.success).toBe(true)
    const w2 = await gitStoreWrite(store, "a.json", { v: 1 }, "same")
    expect(w2.success).toBe(true)
    if (!w2.success) return
    expect(w2.data).toBe("")
  })
})
