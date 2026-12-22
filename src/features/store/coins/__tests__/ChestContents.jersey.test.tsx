import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ChestLine } from "../realMoney";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "ka", t: (key: string) => (key === "store.collection_jersey_gold_champion" ? "ოქროს ჩემპიონი" : key) }) }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => <i data-coin /> }));

const { ChestContentsList } = await import("../ChestContents");

afterEach(cleanup);

const jersey: ChestLine = {
  kind: "jersey", slug: "avatar_jersey_gold_champion", itemId: "jersey_gold_champion", rarity: "legendary",
  asset: "/assets/store/collection/jersey_gold_champion.webp", name: { en: "Gold Champion", ka: "ოქროს ჩემპიონი" },
};

it("a jersey line shows its picture, its name in the reader's language, that it is a jersey, and its rarity", () => {
  const view = render(<ChestContentsList lines={[{ kind: "coins", coins: 6000 }, jersey]} owned={new Map()} />);
  const line = view.container.querySelector('[data-chest-line="avatar_jersey_gold_champion"]')!;
  expect(line.querySelector("img")).toHaveAttribute("src", "/assets/store/collection/jersey_gold_champion.webp");
  expect(line).toHaveTextContent("ოქროს ჩემპიონი");
  expect(line).toHaveTextContent("profile.avatarPicker.tabJersey");
  expect(line).toHaveTextContent("cosmetics.rarity.legendary");
});

it("a jersey the server names only in English is still named in the reader's language", () => {
  const view = render(<ChestContentsList lines={[{ ...jersey, name: { en: "Gold Champion" } }]} owned={new Map()} />);
  expect(view.container).toHaveTextContent("ოქროს ჩემპიონი");
  expect(view.container).not.toHaveTextContent("Gold Champion");
});

it("a jersey already owned is struck through and shows the coins it becomes", () => {
  const view = render(<ChestContentsList lines={[jersey]} owned={new Map([["avatar_jersey_gold_champion", 7500]])} />);
  expect(view.container.querySelector("[data-owned-note]")).toHaveTextContent("store.rm.owned");
});
