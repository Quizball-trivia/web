import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The Quiz Match with Season 3 off is this folder: main's src/features/zone-match and src/features/stadium as of the
 * Season 3 branch point (fb8f18c9 = origin/main for these paths), with only their "@/features/..." imports pointed
 * here. It must stay exactly that: a change belongs in src/features/zone-match (Season 3). FROZEN.json holds each
 * file's hash; regenerate it only when re-freezing from main.
 */
const root = resolve(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe("frozen pre-Season 3 Quiz Match", () => {
  it("is unchanged since it was copied from main", () => {
    const manifest = JSON.parse(readFileSync(join(root, "FROZEN.json"), "utf8")) as Record<string, string>;
    const actual = Object.fromEntries(
      files(root)
        .map((path) => relative(root, path))
        .filter((rel) => rel !== "FROZEN.json" && rel !== join("__tests__", "frozen.test.ts"))
        .sort()
        .map((rel) => [rel, createHash("sha256").update(readFileSync(join(root, rel))).digest("hex")]),
    );
    expect(actual).toEqual(manifest);
  });
});
