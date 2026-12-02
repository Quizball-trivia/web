import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import type { EarnItem } from "../earn/api";

let query = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query ? { q: query } : {}) }));

const item = (over: Partial<EarnItem> & Pick<EarnItem, "slug" | "itemId" | "name" | "path">): EarnItem => ({
  type: "cosmetic",
  slot: "ball",
  rarity: "legendary",
  acquire: "earn",
  buyVia: null,
  season: null,
  owned: false,
  progress: null,
  ownedShare: null,
  ...over,
});
const EARN: EarnItem[] = [
  item({ slug: "zm_ball_explorer", itemId: "explorer", name: { en: "Explorer Ball" }, path: { source: "badge", badge: "all_rounder", target: 5 } }),
  item({ slug: "zm_ball_season3_road", itemId: "season3-road", name: { en: "Season Road Ball · S3" }, path: { source: "road", level: 40, target: 40, season: 3 } }),
];
vi.mock("../earn/api", async (original) => ({ ...(await original<object>()), useEarnItems: () => EARN }));

import { SearchSlot, StoreSearchProvider } from "../search/StoreSearchProvider";
import { EarnRow } from "../earn/EarnRow";

function Store() {
  return (
    <StoreSearchProvider enabled parts={{}} kitIds="">
      <SearchSlot section="balls">
        <section id="balls" data-testid="balls">
          <EarnRow slot="ball" art={() => null} />
        </section>
      </SearchSlot>
    </StoreSearchProvider>
  );
}

const card = (slug: string) => document.querySelector<HTMLElement>(`[data-earn-item="${slug}"]`)!.parentElement!;
const slotHidden = () => screen.getByTestId("balls").closest("[hidden]") !== null;

describe("Earn row under the store search", () => {
  it("an exact search for an earn-only ball keeps its section and card, and only that card", async () => {
    query = "explorer ball";
    render(<Store />);
    await waitFor(() => expect(card("zm_ball_season3_road").style.display).toBe("none"));
    expect(card("zm_ball_explorer").style.display).not.toBe("none");
    expect(slotHidden()).toBe(false);
  });

  it("an unrelated search hides the Earn cards and the section", async () => {
    query = "mosaic 86";
    render(<Store />);
    await waitFor(() => expect(slotHidden()).toBe(true));
    expect(card("zm_ball_explorer").style.display).toBe("none");
  });

  it("links a Road item to the Road only where the Road exists (never in a staging/prod build)", () => {
    query = "";
    render(<Store />);
    const line = document.querySelector('[data-earn-item="zm_ball_season3_road"] [data-earn-line]')!;
    // Tests run outside development: no Road page, so no link to one.
    expect(line.querySelector("a")).toBeNull();
    expect(line.textContent).not.toBe("");
  });
});
