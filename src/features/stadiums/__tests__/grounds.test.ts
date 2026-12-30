import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { kitOf } from "@/features/stadium/ground/kit";
import { STADIUMS } from "../catalog";
import { stadiumPhotoSrc } from "../StadiumPhoto";

describe("every home stadium can be shown and played in", () => {
  it.each(STADIUMS.map((s) => s.id))("%s", (id) => {
    expect(kitOf(id)?.ground.id).toBe(id);
    for (const size of ["card", "wide"] as const) expect(existsSync(path.join(process.cwd(), "public", stadiumPhotoSrc(id, size)))).toBe(true);
  });
});
