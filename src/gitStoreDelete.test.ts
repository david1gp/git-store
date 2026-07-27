import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import * as a from "valibot"
import { gitStoreDelete } from "./gitStoreDelete.js"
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
  const dir = tempDir("git-store-del-")
  const r = await gitStoreOpen({
    dir,
    authorName: "Test",
    authorEmail: "test@example.com",
  })
  if (!r.success) throw new Error(r.errorMessage)
  return r.data
}

describe("gitStoreDelete", () => {
  test("deletes file and commits", async () => {
    const store = await openStore()
    await gitStoreWrite(store, "x.json", { a: 1 }, "add")
    const d = await gitStoreDelete(store, "x.json", "remove x")
    expect(d.success).toBe(true)
    if (!d.success) return
    expect(d.data.length).toBeGreaterThan(0)
    const r = await gitStoreRead(store, "x.json", a.object({ a: a.number() }))
    expect(r.success).toBe(false)
  })

  test("missing file errors", async () => {
    const store = await openStore()
    const d = await gitStoreDelete(store, "nope.json", "rm")
    expect(d.success).toBe(false)
  })

  test("rejects path traversal", async () => {
    const store = await openStore()
    const d = await gitStoreDelete(store, "../evil.json", "evil")
    expect(d.success).toBe(false)
  })
})
