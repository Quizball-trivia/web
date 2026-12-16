import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DressingRoom } from "../layouts/DressingRoom";

const clear = vi.hoisted(() => vi.fn());
vi.mock("../search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => ({ applied: "", clear }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/stadiums/ProfileStadiumBackdrop", () => ({ useHomeStadium: () => null }));

it("opens the matching group and catalogue from each player shortcut, including repeat selections", () => {
  const groups = { hair: "look", jerseys: "kitBag", shorts: "kitBag", socks: "kitBag", boots: "kitBag", balls: "matchDay", stadiums: "matchDay" };
  const ids = Object.keys(groups);
  const { container } = render(<DressingRoom customization={{}} header={null} counts={{}} present={new Set(ids)}
    sections={Object.fromEntries(ids.map(id => [id, id]))} />);
  for (const [id, group] of Object.entries(groups)) {
    const shortcut = container.querySelector(`[data-player-section="${id}"]`)!;
    expect(shortcut).toHaveAccessibleName();
    fireEvent.click(shortcut);
    expect(window.location.hash).toBe(`#${id}`);
    expect(container.querySelector(`[data-store-group="${group}"]`)).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector(`[data-dressing-nav="${id}"]`)).toHaveAttribute("aria-current", "true");
    expect(container.querySelector("[data-dressing-section]")).toHaveTextContent(id);
  }
  expect(clear).toHaveBeenCalledTimes(ids.length);
  fireEvent.click(container.querySelector('[data-store-group="matchDay"]')!);
  fireEvent.click(container.querySelector('[data-player-section="stadiums"]')!);
  expect(container.querySelector('[data-dressing-nav="stadiums"]')).toHaveAttribute("aria-current", "true");
  window.history.replaceState(null, "", "/store");
});
