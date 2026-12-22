import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

import type { Locale } from "@/lib/i18n/locale-config";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";

const locale = vi.hoisted(() => ({ locale: "en" }));
vi.mock("@/contexts/LocaleContext", async () => {
  const { dictionaries } = await import("@/lib/i18n/dictionaries");
  return { useLocale: () => ({ locale: locale.locale, dictionary: dictionaries[locale.locale as Locale], t: (key: string) => key }) };
});

const { toCollectible } = await import("@/features/collection-layouts/model");
const { useHow } = await import("@/features/collection-layouts/shared");

const roadTitle = (id: string, grade: number, target: number): CollectionEntry => ({
  key: `t:${id}|grant:1`, kind: "title", slot: "title", owned: true, rarity: null, earnedOnly: true,
  title: { id, seal: "bronze", params: {} },
  path: { source: "badge", badge: "road_title", grade, target },
});

const caption = (entry: CollectionEntry, full = false) => {
  const { result } = renderHook(() => useHow());
  return result.current(toCollectible(entry, null, entry.title?.id ?? entry.key), full);
};

describe("unlock caption for a title", () => {
  it("a Road title says its own rule, never the carrier badge's key or a badge grade", () => {
    for (const full of [false, true]) {
      const text = caption(roadTitle("season_regular", 1, 6), full);
      expect(text).toBe("Reach Season Pass level 6");
      expect(text).not.toMatch(/road_title|badge|Bronze/);
    }
    expect(caption(roadTitle("road_finisher", 3, 50))).toBe("Finish the Season Pass (level 50)");
  });

  it("in another language too", () => {
    locale.locale = "de";
    try {
      expect(caption(roadTitle("halfway_hero", 2, 25))).toBe("Erreiche Saisonpass-Level 25");
    } finally {
      locale.locale = "en";
    }
  });

  it("a title carried by an unknown title-only badge falls back to the word Title", () => {
    expect(caption({ ...roadTitle("future_title", 1, 1), path: { source: "badge", badge: "future_carrier", grade: 1, target: 1 } })).toBe("Title");
  });

  it("a title from a named badge keeps the badge's rule at its step", () => {
    const entry: CollectionEntry = { ...roadTitle("perfectionist", 2, 5), path: { source: "badge", badge: "perfect_match", grade: 2, target: 5 } };
    expect(caption(entry)).toMatch(/^Kick Off: every question right first time/);
  });
});
