# @adaptive-ds/git-store

Git-tracked JSON file storage: every create/edit/delete is committed, and optionally pushed.

## Why

Sometimes you want a small amount of structured data (config, project definitions, records) to be **auditable and revertible** without running a database. A git repo already gives you that: history, diffs, blame, revert, and a remote as an off-machine backup.

This library is the thin layer that makes a directory of JSON files behave like a store:

- **Every write is a commit.** No separate "save" and "commit" step, so history can never drift from the files on disk.
- **Validated reads.** Files are parsed and checked against a valibot schema, so corrupt or hand-edited data surfaces as an error instead of a runtime surprise.
- **Path traversal is rejected.** Relative paths are checked before touching the filesystem, so a caller-supplied name like `../../outside.json` cannot escape the store.
- **No shell injection.** Git runs via `Bun.spawn` with an argv array — never string interpolation into a shell.
- **Never throws.** Every fallible function returns a `Result` from `@adaptive-ds/result`.

## Install

```bash
bun add @adaptive-ds/git-store @adaptive-ds/result valibot
```

## Usage

```ts
import * as a from "valibot"
import { gitStoreOpen, gitStoreWrite, gitStoreRead, gitStoreList, gitStoreHistory } from "@adaptive-ds/git-store"

const opened = await gitStoreOpen({
  dir: "/var/lib/my-store",
  autoPush: false,
  branch: "main",
  authorName: "my-app",
  authorEmail: "my-app@example.com",
})
if (!opened.success) return opened
const store = opened.data

await gitStoreWrite(store, "items/hello.json", { hi: true }, "add hello")

const itemSchema = a.object({ hi: a.boolean() })
const read = await gitStoreRead(store, "items/hello.json", itemSchema)
if (read.success) console.log(read.data.hi)

const files = await gitStoreList(store, "items")
const log = await gitStoreHistory(store, "items/hello.json", 10)
```

`gitStoreOpen` creates the directory and runs `git init` if the path is not a repo yet, so a fresh install needs no setup.

## API

| function                                       | returns                | notes                                                  |
| ---------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| `gitStoreOpen(options)`                        | `GitStore`             | mkdir + `git init` if needed; sets local author config |
| `gitStoreWrite(store, relPath, data, message)` | `string`               | writes pretty JSON, `git add`, commit; returns sha     |
| `gitStoreRead(store, relPath, schema)`         | `T`                    | reads, parses, validates with valibot                  |
| `gitStoreDelete(store, relPath, message)`      | `string`               | `git rm` + commit; returns sha                         |
| `gitStoreList(store, subDir?)`                 | `string[]`             | recursive `.json` paths, sorted, `.git` excluded       |
| `gitStoreCommit(store, message)`               | `string`               | commits pending changes; `""` if nothing to commit     |
| `gitStoreHistory(store, relPath?, limit?)`     | `GitStoreCommitInfo[]` | `{ sha, date, author, message }`                       |
| `gitStorePathIsSafe(relPath)`                  | `string`               | rejects absolute paths, `..` segments, null bytes      |
| `gitStoreRun(store, args)`                     | `string`               | escape hatch: run arbitrary git argv in the store      |

Set `autoPush: true` to `git push origin <branch>` after each commit; a failing push is returned as an error.

## Result

Nothing throws. Fallible functions return `Result<T>` / `PromiseResult<T>`:

```ts
const r = await gitStoreWrite(store, "a.json", data, "msg")
if (!r.success) console.error(`${r.op}: ${r.errorMessage}`)
```

## Dev

```bash
bun test
```
