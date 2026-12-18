import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ItemThumb } from "../ItemThumb";
import type { CollectionEntry } from "../api";

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

it.each([
  ["road-card-move", "rainbow-header"],
  ["road-card-move-gold", "golden-juggle"],
  ["rainbow-header", "rainbow-header"],
])("shows the actual trick for %s on unlock and in the collection", (itemId, animation) => {
  const entry: CollectionEntry = { key: itemId, kind: "item", slot: "card_animation", owned: true, itemId, rarity: "rare", earnedOnly: true };
  const view = render(<ItemThumb entry={entry} owner={null} still={false} playing />);
  expect(view.container.querySelector("[data-card-animation]")).toHaveAttribute("data-card-animation", animation);
  view.rerender(<ItemThumb entry={entry} owner={{ skin: "skin_male_white" }} />);
  expect(view.container.querySelector("[data-card-animation]")).toHaveAttribute("data-card-animation", animation);
});
