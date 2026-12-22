import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DressingRoom } from "../layouts/DressingRoom";

const clear = vi.hoisted(() => vi.fn());
vi.mock("../search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => ({ applied: "", clear }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/stadiums/ProfileStadiumBackdrop", () => ({ useHomeStadium: () => null }));

afterEach(cleanup);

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

it.each([
  ["scrolled past", -400, true],
  ["low on the screen", 700, true],
  ["already in the upper half", 200, false],
])("a picked section goes to the items, never to the top of the page (%s)", (_, top, moves) => {
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => { run(); return 0; });
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const { container } = render(<DressingRoom customization={{}} header={null} counts={{}} present={new Set(["hair", "crates"])} sections={{ hair: "hair", crates: "crates" }} />);
  const room = container.querySelector<HTMLElement>("[data-dressing-room]")!;
  room.getBoundingClientRect = () => new DOMRect(0, top, 800, 900);
  room.scrollIntoView = vi.fn();
  for (const group of container.querySelectorAll('[data-store-group][aria-expanded="false"]')) fireEvent.click(group);
  fireEvent.click(container.querySelector('[data-dressing-nav="hair"]')!);
  expect(room.scrollIntoView).toHaveBeenCalledTimes(moves ? 1 : 0);
  expect(scrollTo).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  scrollTo.mockRestore();
  window.history.replaceState(null, "", "/store");
});
