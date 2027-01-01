import { expect, it } from "vitest";
import { getAvatarPart } from "@/lib/avatars/parts";
import { WHEEL_TR } from "../wheel.tr";

it("every shirt on the wheels exists, and no wheel has the same label twice", () => {
  for (const step of WHEEL_TR.steps) {
    expect(new Set(step.options.map(({ label }) => label)).size).toBe(step.options.length);
    for (const option of step.options) if (option.shirt) expect(getAvatarPart(option.shirt), option.shirt).not.toBeNull();
  }
});
