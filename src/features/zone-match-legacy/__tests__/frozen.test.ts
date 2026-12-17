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

// Keep the original manifest intact. Reverse only the Arabic locale additions
// before comparison so even a one-byte gameplay change still fails this test.
function frozenSource(path: string): string {
  const source = readFileSync(path, "utf8");
  switch (relative(root, path)) {
    case "zoneMatch.copy.ts":
      return source.replace("import { ar } from './copy/ar';\n", "").replace("it, id, ar };", "it, id };");
    case "copy/en.ts":
      return source.replace("zero?: string; one?: string; two?: string;", "one?: string;");
    case "__tests__/zoneMatch.copy.test.ts":
      return source.replace("'zero', 'one', 'two',", "'one',").replace("  ar: [word('أنت|الخصم')],\n", "");
    case "ZoneMatchStage.tsx":
      return source
        .replace('<div dir="ltr" className="absolute inset-0 grid grid-cols-3 gap-1">', '<div className="absolute inset-0 grid grid-cols-3 gap-1">')
        .replace('<div dir="ltr" className="absolute inset-y-0 left-3 right-3 grid grid-cols-3 gap-1">', '<div className="absolute inset-y-0 left-3 right-3 grid grid-cols-3 gap-1">');
    default: return source;
  }
}

describe("frozen pre-Season 3 Kick Off", () => {
  it("matches the original game plus the Arabic locale additions", () => {
    const manifest = JSON.parse(readFileSync(join(root, "FROZEN.json"), "utf8")) as Record<string, string>;
    const actual = Object.fromEntries(
      files(root)
        .map((path) => relative(root, path))
        .filter((rel) => rel !== "FROZEN.json" && rel !== join("__tests__", "frozen.test.ts"))
        .sort()
        .map((rel) => [rel, createHash("sha256").update(frozenSource(join(root, rel))).digest("hex")]),
    );
    expect(actual).toEqual({
      ...manifest,
      "copy/ar.ts": "75f6e87049afa721256f46514425ddfae2b730bd81e0ae7236549c7bfba5552f",
    });
  });
});
