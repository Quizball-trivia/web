import { act, cleanup, fireEvent, render } from "@testing-library/react";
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
    expect(container.querySelector(`[data-store-group="${group}"]`)).toHaveAttribute("aria-pressed", "true");
    // A tab with one section has no chips to choose from.
    if (id !== "hair") expect(container.querySelector(`[data-dressing-nav="${id}"]`)).toHaveAttribute("aria-current", "true");
    expect(container.querySelector("[data-dressing-section]")).toHaveTextContent(id);
  }
  expect(clear).toHaveBeenCalledTimes(ids.length);
  fireEvent.click(container.querySelector('[data-store-group="matchDay"]')!);
  fireEvent.click(container.querySelector('[data-player-section="stadiums"]')!);
  expect(container.querySelector('[data-dressing-nav="stadiums"]')).toHaveAttribute("aria-current", "true");
  window.history.replaceState(null, "", "/store");
});

it("shows every tab at once, opens a tab on its first section, and keeps toxic links working", () => {
  const present = new Set(["toxic-celebrations", "toxic-emotes", "celebrations", "tifos", "card-animations", "jerseys", "boots"]);
  const { container } = render(<DressingRoom customization={{}} header={null} counts={{}} present={present} sections={Object.fromEntries([...present].map((id) => [id, id]))} />);
  const tabs = () => [...container.querySelectorAll("[data-store-group]")].map((el) => el.getAttribute("data-store-group"));
  const chips = () => [...container.querySelectorAll("[data-dressing-nav]")].map((el) => el.getAttribute("data-dressing-nav"));
  expect(tabs()).toEqual(["toxic", "celebrations", "emotes", "kitBag"]);
  // All toxic animations are one list, with the emotes under it.
  expect(chips()).toEqual([]);
  expect(container.querySelector("[data-dressing-section]")).toHaveTextContent("toxic-celebrationstoxic-emotes");
  fireEvent.click(container.querySelector('[data-store-group="kitBag"]')!);
  expect(container.querySelector("[data-dressing-section]")).toHaveTextContent("jerseys");
  expect(chips()).toEqual(["jerseys", "boots"]);
  // Every animation that is not toxic is together.
  fireEvent.click(container.querySelector('[data-store-group="celebrations"]')!);
  expect(chips()).toEqual(["celebrations", "tifos", "card-animations"]);
  // One section only: no chips to choose from.
  fireEvent.click(container.querySelector('[data-store-group="emotes"]')!);
  expect(container.querySelector("[data-dressing-section]")).toHaveTextContent("toxic-emotes");
  expect(chips()).toEqual([]);
  expect(container.querySelector("[data-dressing-section]")).not.toHaveTextContent("toxic-celebrations");
  for (const old of ["toxic", "toxic-goals", "toxic-moments"]) {
    act(() => { window.location.hash = "#balls"; window.location.hash = `#${old}`; window.dispatchEvent(new HashChangeEvent("hashchange")); });
    expect(container.querySelector("[data-dressing-section]")).toHaveTextContent("toxic-celebrations");
  }
  expect(tabs()).toHaveLength(4);
  window.history.replaceState(null, "", "/store");
});

it("a picked section goes to the items, never to the top of the page", () => {
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => { run(); return 0; });
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const { container } = render(<DressingRoom customization={{}} header={null} counts={{}} present={new Set(["hair", "crates"])} sections={{ hair: "hair", crates: "crates" }} />);
  const room = container.querySelector<HTMLElement>("[data-dressing-room]")!;
  room.scrollIntoView = vi.fn();
  const items = container.querySelector<HTMLElement>("[data-dressing-section]")!;
  container.querySelector<HTMLElement>("[data-store-menu]")!.getBoundingClientRect = () => ({ bottom: 145 }) as DOMRect;
  // Behind the menu or above it: picking a tab brings its items back; in sight, the page stays where it is.
  items.getBoundingClientRect = () => ({ top: 160 }) as DOMRect;
  fireEvent.click(container.querySelector('[data-store-group="crates"]')!);
  expect(room.scrollIntoView).not.toHaveBeenCalled();
  items.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
  fireEvent.click(container.querySelector('[data-store-group="look"]')!);
  expect(room.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  expect(scrollTo).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  scrollTo.mockRestore();
  window.history.replaceState(null, "", "/store");
});
