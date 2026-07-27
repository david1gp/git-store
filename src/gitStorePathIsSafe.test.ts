import { describe, expect, test } from "bun:test"
import { gitStorePathIsSafe } from "./gitStorePathIsSafe.js"

describe("gitStorePathIsSafe", () => {
  test("accepts relative paths", () => {
    expect(gitStorePathIsSafe("a.json").success).toBe(true)
    expect(gitStorePathIsSafe("a/b.json").success).toBe(true)
  })

  test("rejects traversal and absolute", () => {
    expect(gitStorePathIsSafe("../evil.json").success).toBe(false)
    expect(gitStorePathIsSafe("/abs.json").success).toBe(false)
    expect(gitStorePathIsSafe("a/../../x").success).toBe(false)
    expect(gitStorePathIsSafe("a\0b").success).toBe(false)
  })
})
