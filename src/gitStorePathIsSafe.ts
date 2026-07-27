import { createResult, createResultError, type Result } from "#result"

export function gitStorePathIsSafe(relPath: string): Result<string> {
  const op = "gitStorePathIsSafe"
  if (!relPath || relPath.length === 0) {
    return createResultError(op, "path must be non-empty", relPath)
  }
  if (relPath.includes("\0")) {
    return createResultError(op, "path must not contain null bytes", relPath)
  }
  if (relPath.startsWith("/")) {
    return createResultError(op, "path must be relative (no leading /)", relPath)
  }
  const segments = relPath.split(/[/\\]/)
  for (const seg of segments) {
    if (seg === "..") {
      return createResultError(op, "path must not contain .. segments", relPath)
    }
  }
  return createResult(relPath)
}
