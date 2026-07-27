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
  const dir = tempDir("git-store-read-")
  const r = await gitStoreOpen({
    dir,
    authorName: "Test",
    authorEmail: "test@example.com",
  })
  if (!r.success) throw new Error(r.errorMessage)
  return r.data
}

describe("gitStoreRead", () => {
  test("missing file", async () => {
    const store = await openStore()
    const r = await gitStoreRead(store, "nope.json", a.object({}))
    expect(r.success).toBe(false)
    if (r.success) return
    expect(r.errorMessage).toContain("not found")
  })

  test("schema validation failure", async () => {
    const store = await openStore()
    await gitStoreWrite(store, "bad.json", { n: "x" }, "bad")
    const r = await gitStoreRead(store, "bad.json", a.object({ n: a.number() }))
    expect(r.success).toBe(false)
  })

  test("rejects path traversal", async () => {
    const store = await openStore()
    const r = await gitStoreRead(store, "../evil.json", a.object({}))
    expect(r.success).toBe(false)
  })
})
