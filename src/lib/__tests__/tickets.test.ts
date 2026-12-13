import { afterEach, describe, expect, it, vi } from "vitest";

const flags = vi.hoisted(() => ({ season3: false }));
vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() {
    return flags.season3;
  },
}));

const { ticketsOff } = await import("@/lib/tickets");

describe("ticketsOff", () => {
  afterEach(() => {
    flags.season3 = false;
  });

  it("is on only with Season 3 and a wallet that says tickets are off", () => {
    flags.season3 = true;
    expect(ticketsOff({ ticketsEnabled: false })).toBe(true);
    expect(ticketsOff({})).toBe(false);
    expect(ticketsOff(undefined)).toBe(false);
    expect(ticketsOff(null)).toBe(false);
  });

  it("is off without the Season 3 flag, whatever the wallet says", () => {
    expect(ticketsOff({ ticketsEnabled: false })).toBe(false);
    expect(ticketsOff({})).toBe(false);
  });
});
