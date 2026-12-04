import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { Collectible } from "@/features/collection-layouts/model";
import type { Locale } from "@/lib/i18n/locale-config";

const motion = vi.hoisted(() => ({ reduce: false }));
const lang = vi.hoisted(() => ({ locale: "en" as string }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => motion.reduce }));
vi.mock("@/contexts/LocaleContext", async () => {
  const { translateDictionary } = await import("@/lib/i18n/client-messages");
  const dictionaries: Record<string, Record<string, unknown>> = {
    en: (await import("@/messages/en.json")).default,
    de: (await import("@/messages/de.json")).default,
    fr: (await import("@/messages/fr.json")).default,
    ka: (await import("@/messages/ka.json")).default,
  };
  return {
    useLocale: () => ({
      locale: lang.locale as Locale,
      setLocale: () => undefined,
      t: (key: Parameters<typeof translateDictionary>[1], params?: Record<string, string | number>) => translateDictionary(dictionaries[lang.locale], key, params),
    }),
  };
});

const { UnlockMoment } = await import("../UnlockMoment");

const card = (slot: "ball" | "badge", rarity: "starter" | "legendary"): Collectible => ({
  key: `p:${slot}:${rarity}`, slot, owned: true, family: "road", step: 1, stepLabel: "L1", progress: null, ratio: 1, iconic: false, name: "x",
  entry: { key: `p:${slot}:${rarity}`, kind: "item", slot, owned: true, rarity, earnedOnly: true } as Collectible["entry"],
});

const LABELS: Record<string, { tap: string; kind: string; badge: string; legendary: string; starter: string; see: string; next: string; done: string; close: string }> = {
  en: { tap: "Tap to reveal", kind: "New ball", badge: "New badge", legendary: "Legendary", starter: "Starter", see: "See in collection", next: "Next", done: "Done", close: "Close" },
  de: { tap: "Tippen zum Aufdecken", kind: "Neuer Ball", badge: "Neues Abzeichen", legendary: "Legendär", starter: "Starter", see: "In der Sammlung ansehen", next: "Weiter", done: "Fertig", close: "Schließen" },
  fr: { tap: "Touche pour révéler", kind: "Nouveau ballon", badge: "Nouveau badge", legendary: "Légendaire", starter: "Débutant", see: "Voir dans la collection", next: "Suivant", done: "Terminé", close: "Fermer" },
  ka: { tap: "შეეხე გასახსნელად", kind: "ახალი ბურთი", badge: "ახალი ბეიჯი", legendary: "ლეგენდარული", starter: "საწყისი", see: "კოლექციაში ნახვა", next: "შემდეგი", done: "დასრულება", close: "დახურვა" },
};

const text = (selector: string) => document.querySelector(selector)?.textContent;

describe("UnlockMoment labels", () => {
  afterEach(() => { cleanup(); });

  describe.each(Object.keys(LABELS))("%s", (locale) => {
    const L = LABELS[locale]!;

    it("face down: the reveal prompt is translated", () => {
      lang.locale = locale;
      motion.reduce = false;
      render(<UnlockMoment queue={[{ item: card("ball", "legendary"), how: "", face: <span>face</span> }]} owner={null} onDone={vi.fn()} />);
      expect(text("[data-unlock-skip]")).toBe(L.tap);
    });

    it("face up: the type, rarity, Next, See in collection and Close are translated; the last card says Done", () => {
      lang.locale = locale;
      motion.reduce = true;
      render(<UnlockMoment queue={[{ item: card("ball", "legendary"), how: "", face: <span>face</span> }, { item: card("badge", "starter"), how: "", face: <span>face</span> }]} owner={null} onDone={vi.fn()} onSee={vi.fn()} />);
      const dialog = document.querySelector("[role=dialog]")!;
      expect(dialog.getAttribute("aria-label")).toBe(L.kind);
      expect(dialog.querySelector("button[aria-label]")?.getAttribute("aria-label")).toBe(L.close);
      expect(text("[data-unlock-stage] > p")).toContain(L.kind);
      expect(document.body.textContent).toContain(L.legendary);
      expect(text("[data-unlock-see]")?.trim()).toBe(L.see);
      expect(text("[data-unlock-next]")).toBe(L.next);
      fireEvent.click(document.querySelector("[data-unlock-next]")!);
      expect(text("[data-unlock-stage] > p")).toContain(L.badge);
      expect(document.body.textContent).toContain(L.starter);
      expect(text("[data-unlock-next]")).toBe(L.done);
    });
  });
});
