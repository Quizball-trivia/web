import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { StoreProductDTO } from "@/lib/queries/store.queries";
import { chestsFrom, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import { EMOTE_SETS } from "@/features/emotes/emotes";
import { TOXIC_ITEMS } from "../catalog";

// Owner 12-30: the Toxic Cards are bought with money as the pack, none of them for coins.
const PACK = {
  id: "pack", slug: "s3_toxic_cards", type: "chest", name: { en: "Toxic Cards" }, description: {}, priceCents: 599, currency: "usd", displayAmount: 0,
  metadata: { season: 3, chestId: "toxic_cards", coins: 0, limit: "account", contents: TOXIC_ITEMS.map(({ slug }) => ({ slug, quantity: 1 })) },
} as unknown as StoreProductDTO;
const offer = { slug: "s3_toxic_cards", quoteHash: "q", claimed: false, choices: null, quote: { productSlug: "s3_toxic_cards", priceCents: 349, coins: 0, totalCoins: 0, converted: [], items: [], choice: null } } as unknown as RealMoneyOffer;

const state = vi.hoisted(() => ({ signedIn: true, products: [] as unknown[], owned: [] as string[], offer: null as unknown, open: vi.fn() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (pick: (s: unknown) => unknown) => pick({ status: state.signedIn ? "authenticated" : "anonymous", user: null }) }));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreProducts: () => ({ data: { items: state.products } }),
  useStoreInventory: () => ({ data: { items: state.owned.map((slug) => ({ slug })) } }),
  getStoreProductsQuery: () => ({ queryKey: ["products"], queryFn: () => null }),
}));
vi.mock("@/features/play-redesign/cosmetics/quizMatchItems", () => ({ useQuizMatchItems: () => ({ my: { celebration: "knee", celebrations: [] }, equip: vi.fn(), coins: 500_000 }) }));
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ SearchItem: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/features/store/coins/LinePreview", () => ({ useBuyer: () => ({}) }));
vi.mock("../ToxicStage", () => ({ ToxicStage: () => null }));
vi.mock("@/features/store/coins/CoinsSection", () => ({
  useRealMoneyShop: () => ({
    signedIn: state.signedIn, open: state.open, chests: chestsFrom(state.products as StoreProductDTO[]),
    offerBySlug: new Map(state.offer ? [["s3_toxic_cards", state.offer]] : []),
    buyLabel: () => "$3.49",
  }),
}));

const { ToxicSection } = await import("../ToxicSection");
const { ToxicContents } = await import("../ToxicContents");
const cards = () => [...document.querySelectorAll("[data-toxic-card]")];
const packButtons = (root: ParentNode = document) => [...root.querySelectorAll<HTMLButtonElement>("[data-toxic-pack]")];

beforeEach(() => { Object.assign(state, { signedIn: true, products: [PACK], owned: [], offer }); state.open.mockClear(); });

describe("the Toxic Cards are sold as the pack alone", () => {
  it("shows every one while the pack is on sale, at the pack's price and never in coins", () => {
    render(<ToxicSection shelf="toxic-celebrations" />);
    expect(cards()).toHaveLength(17);
    expect(packButtons()).toHaveLength(17);
    expect(cards()[0]).toHaveTextContent("store.toxic.wholePack$3.49");
    expect(document.querySelector('img[src*="coin"], [data-coins-short]')).toBeNull();
    fireEvent.click(packButtons()[0]!);
    expect(state.open).toHaveBeenCalledWith(expect.objectContaining({ kind: "chest", offer }));
  });

  it("ignores a coin price an older server still lists", () => {
    state.products = [PACK, { ...PACK, slug: "toxic_emotes_match", type: "cosmetic", currency: "coins", priceCents: 5_000, metadata: { game: "profile", slot: "emote_set", itemId: "match", rarity: "epic" } }];
    render(<ToxicSection shelf="toxic-emotes" />);
    expect(cards()).toHaveLength(4);
    expect(document.body).not.toHaveTextContent("5,000");
  });

  it("an item's own window sells the pack too", () => {
    render(<ToxicSection shelf="toxic-emotes" />);
    fireEvent.click(screen.getByRole("button", { name: "store.toxic.set.match" }));
    const sheet = document.querySelector("[data-toxic-sheet]")!;
    fireEvent.click(packButtons(sheet)[0]!);
    expect(state.open).toHaveBeenCalledTimes(1);
  });

  it("every emote can be read: on the cards, in a set's window and in the pack's contents", () => {
    const all = Object.values(EMOTE_SETS).flat();
    const said = (root: ParentNode) => [...root.querySelectorAll("[data-emote]")].map((el) => el.getAttribute("data-emote"));
    const cardsShown = render(<ToxicSection shelf="toxic-emotes" />);
    expect(said(document)).toEqual(all);
    fireEvent.click(screen.getByRole("button", { name: "store.toxic.set.auction" }));
    expect(said(document.querySelector("[data-toxic-sheet]")!)).toEqual([...EMOTE_SETS.auction]);
    cardsShown.unmount();
    const onPick = vi.fn();
    render(<ToxicContents onPick={onPick} mine={new Set(["toxic_emotes_faces"])} />);
    expect(said(document)).toEqual(all);
    expect(screen.getByText("29")).toBeInTheDocument();
    expect(document.querySelector('[data-toxic-item="toxic_emotes_faces"]')).toHaveTextContent("store.owned");
    fireEvent.click(document.querySelector('[data-toxic-item="toxic_emotes_match"]')!);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ slug: "toxic_emotes_match" }));
  });

  it("a visitor sees them and is asked to sign in", () => {
    Object.assign(state, { signedIn: false, offer: null });
    render(<ToxicSection shelf="toxic-emotes" />);
    expect(packButtons()[0]).toBeEnabled();
    expect(packButtons()[0]).toHaveTextContent("store.rm.signInToBuy");
  });

  it("nothing to open: the button waits; an owned one has none", () => {
    Object.assign(state, { offer: null, owned: ["toxic_emotes_faces"] });
    render(<ToxicSection shelf="toxic-emotes" />);
    expect(packButtons()).toHaveLength(3);
    expect(packButtons().every((button) => button.disabled)).toBe(true);
  });

  it("off sale, only the player's own are left", () => {
    Object.assign(state, { products: [], owned: ["toxic_emotes_faces"] });
    render(<ToxicSection shelf="toxic-emotes" />);
    expect(cards().map((card) => card.getAttribute("data-toxic-card"))).toEqual(["toxic_emotes_faces"]);
  });
});

it("the pack is drawn from its slugs alone: none of its items is in the catalogue", () => {
  const [chest] = chestsFrom([PACK]);
  expect(chest?.tier).toBe("toxic_cards");
  expect(chest?.lines).toHaveLength(21);
});
