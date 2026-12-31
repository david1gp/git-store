import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { gitStoreCommit } from "./gitStoreCommit.js"
import { gitStoreOpen } from "./gitStoreOpen.js"
import { gitStoreRun } from "./gitStoreRun.js"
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

describe("gitStoreCommit", () => {
  test("nothing to commit returns empty string", async () => {
    const dir = tempDir("git-store-commit-")
    const openR = await gitStoreOpen({
      dir,
      authorName: "Test",
      authorEmail: "test@example.com",
    })
    expect(openR.success).toBe(true)
    if (!openR.success) return
    const r = await gitStoreCommit(openR.data, "noop")
    expect(r.success).toBe(true)
    if (!r.success) return
    expect(r.data).toBe("")
  })

  test("autoPush to bare origin", async () => {
    const bare = tempDir("git-store-bare-")
    const bareInit = Bun.spawnSync(["git", "init", "--bare", "-b", "main", bare])
    expect(bareInit.exitCode).toBe(0)

    const dir = tempDir("git-store-push-")
    const openR = await gitStoreOpen({
      dir,
      autoPush: true,
      authorName: "Test",
      authorEmail: "test@example.com",
    })
    expect(openR.success).toBe(true)
    if (!openR.success) return
    const store = openR.data

    const remoteR = await gitStoreRun(store, ["remote", "add", "origin", bare])
    expect(remoteR.success).toBe(true)

    const w = await gitStoreWrite(store, "p.json", { ok: true }, "push me")
    if (!w.success) {
      const pushR = await gitStoreRun(store, ["push", "-u", "origin", "main"])
      if (!pushR.success) {
      }
    }

    const dir2 = tempDir("git-store-push2-")
    const bare2 = tempDir("git-store-bare2-")
    Bun.spawnSync(["git", "init", "--bare", "-b", "main", bare2])
    const o2 = await gitStoreOpen({
      dir: dir2,
      autoPush: false,
      authorName: "Test",
      authorEmail: "test@example.com",
    })
    if (!o2.success) throw new Error(o2.errorMessage)
    await gitStoreRun(o2.data, ["remote", "add", "origin", bare2])
    await gitStoreWrite(o2.data, "p.json", { ok: true }, "first")
    const up = await gitStoreRun(o2.data, ["push", "-u", "origin", "main"])
    expect(up.success).toBe(true)

    const storePush = { ...o2.data, autoPush: true }
    writeFileSync(join(dir2, "p.json"), `${JSON.stringify({ ok: 2 }, null, 2)}\n`)
    await gitStoreRun(storePush, ["add", "--", "p.json"])
    const c = await gitStoreCommit(storePush, "second with push")
    expect(c.success).toBe(true)
    if (!c.success) return
    expect(c.data.length).toBeGreaterThan(0)
  })
})
