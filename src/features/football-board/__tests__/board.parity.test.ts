import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * These rules run on the server too, as a byte-identical copy in the backend's
 * src/modules/room/games/football-treble/engine. A failure means a rules file changed without running
 * `npx tsx scripts/treble-engine-parity.ts --web <this-repo> --sync --write` in the backend repo.
 */
describe("football treble engine parity", () => {
  it("the rules files match the committed manifest", () => {
    const root = resolve(import.meta.dirname, "../../../..");
    const manifest = JSON.parse(readFileSync(resolve(root, "src/features/football-board/PARITY.json"), "utf8")) as Record<string, string>;
    const hashes = Object.fromEntries(Object.keys(manifest).map((p) => [p, createHash("sha256").update(readFileSync(resolve(root, p), "utf8")).digest("hex")]));
    expect(hashes).toEqual(manifest);
  });
});
