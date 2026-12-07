import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import heroes from "../word-hero-assets.json";

const widths = [384, 640, 672, 720, 750, 1080, 1200, 1600] as const;

describe("pre-encoded word-game heroes", () => {
  it("ships every referenced format/width under its actual content hash", () => {
    for (const variants of Object.values(heroes)) {
      for (const format of ["avif", "webp"] as const) {
        expect(Object.keys(variants[format]).map(Number)).toEqual(widths);
        for (const url of Object.values(variants[format])) {
          const bytes = readFileSync(path.join(process.cwd(), "public", url));
          const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
          expect(url).toContain(`.${digest}.${format}`);
        }
      }
    }
  });
});
