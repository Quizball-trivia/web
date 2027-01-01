import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The files with the real questions of the practice rounds may be downloaded only by the round that plays them: they are
 * reached by import() alone, from the one loader of each. A plain import puts them into the file of whoever wrote it.
 */
const SRC = resolve(__dirname, "../../..");
const LOADERS: Record<string, string[]> = {
  "features/demos/data/demoPoolSessions.ts": ["features/demos/data/demoDailySessions.ts"],
  "features/demos/data/demoDailySessions.ts": ["features/demos/DemoDailyChallenge.tsx", "features/playground/registry.tsx"],
  "features/coin-samples/data/sampleQuestions.ts": ["features/coin-samples/practiceSets.ts"],
  "features/coin-samples/data/sampleSquadSpin.ts": ["features/coin-samples/practiceSets.ts"],
};
const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return name === "__tests__" ? [] : files(path);
  return /\.tsx?$/.test(name) ? [path] : [];
});
const find = (from: string, spec: string): string | null => {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  const path = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => base + end).find((p) => existsSync(p) && statSync(p).isFile());
  return path ? relative(SRC, path) : null;
};
/** Static imports and re-exports that are more than types, and import()s. */
const importsOf = (path: string) => {
  const source = readFileSync(path, "utf8");
  const list = (form: RegExp) => [...source.matchAll(form)].map((m) => find(path, m[1]!)).filter((p): p is string => p !== null);
  return { plain: list(/^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm), lazy: list(/import\(\s*["']([^"']+)["']\s*\)/g) };
};

describe("who downloads the practice questions", () => {
  const all = new Map(files(SRC).map((path) => [relative(SRC, path), importsOf(path)]));
  it("nobody imports them plainly", () => {
    expect(all.size).toBeGreaterThan(1000);
    for (const set of Object.keys(LOADERS)) expect([...all].filter(([, { plain }]) => plain.includes(set)).map(([path]) => path), set).toEqual([]);
  });
  it.each(Object.entries(LOADERS))("%s has its own loaders and no others", (set, loaders) => {
    expect(existsSync(join(SRC, set))).toBe(true);
    expect([...all].filter(([, { lazy }]) => lazy.includes(set)).map(([path]) => path).sort()).toEqual(loaders);
  });
  it("what every room or coin game downloads holds invented questions only", () => {
    // Each of them is written by the one generator of an invented universe, and nothing else.
    for (const path of ["features/demos/data/demoQuestions.ts", "features/training/data/trainingQuestions.ts", "features/mini-games/data/trivia.ts"]) {
      const source = readFileSync(join(SRC, path), "utf8");
      expect(source, path).toContain("inventedQuestions(");
      expect(source, path).not.toMatch(/\b(?:prompt|q|options)"?: ?["'`[{]/);
    }
  });
  it("a daily round brings no other game's file", () => {
    expect(all.get("features/demos/DemoDailyChallenge.tsx")!.plain.filter((path) => /Game\.tsx$/.test(path))).toEqual([]);
  });
});
