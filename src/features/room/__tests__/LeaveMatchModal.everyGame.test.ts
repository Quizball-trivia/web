import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FEATURES = path.join(process.cwd(), "src/features");
/** Every file that calls the server's "leave this match for good". */
const leavers = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === "__tests__" || entry.name === "playground" || entry.name.endsWith("-legacy") ? [] : leavers(full);
  return entry.name.endsWith(".tsx") && /\broom\.leave\b|grid\.actions\.forfeit/.test(readFileSync(full, "utf8")) ? [full] : [];
});
/** These hand the call to a board or a gate that asks (or that has not started the match yet). */
const PASSES_ON = ["aproximado/RoomMatchScreen.tsx", "wordgames/RoomGameShell.tsx", "football-board/TrebleRoom.tsx"];

describe("no online game leaves a match without the shared window (Kick Off shipped without it, 2026-12-21)", () => {
  const files = leavers(FEATURES).map((file) => path.relative(FEATURES, file));
  it("finds the games", () => expect(files.length).toBeGreaterThan(12));
  it.each(files.filter((file) => !PASSES_ON.includes(file)))("%s", (file) => {
    const source = readFileSync(path.join(FEATURES, file), "utf8");
    const outside = source.replace(/<LeaveMatchModal[\s\S]*?\/>/g, "");
    expect(source).toContain("<LeaveMatchModal");
    expect(outside).not.toMatch(/\broom\.leave\b|grid\.actions\.forfeit/);
  });
});
