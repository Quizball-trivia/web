import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { library, ranked, SMALL_ART } from "../art";

it("every game picture has its small copy", () => {
  for (const { image } of [...ranked, ...library]) expect(existsSync(`public${SMALL_ART}${image}`), image).toBe(true);
});
