import { afterEach, describe, expect, it, vi } from "vitest";

const read = async (season3: boolean) => {
  vi.resetModules();
  vi.doMock("@/lib/config", () => ({ SEASON_3_ENABLED: season3 }));
  const { translateDictionary } = await import("../client-messages");
  const ka = (await import("@/messages/ka.json")).default;
  return { unit: (d?: typeof ka) => translateDictionary(d, "leaderboard.colRP"), next: translateDictionary(undefined, "playSeason3.dialog.rpToNext", { rp: 40, tier: "Captain" }), ka };
};

describe("the rating's unit in the copy", () => {
  afterEach(() => { vi.doUnmock("@/lib/config"); vi.resetModules(); });

  it("is Elo in Season 3, in the reader's language", async () => {
    const s3 = await read(true);
    expect(s3.unit()).toBe("Elo");
    expect(s3.unit(s3.ka)).toBe("ელო");
    expect(s3.next).toContain("40 Elo");
  });

  it("stays RP until then", async () => {
    const s2 = await read(false);
    expect(s2.unit()).toBe("RP");
    expect(s2.next).toContain("40 RP");
  });
});
