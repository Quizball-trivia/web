import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ALL_AVATAR_PARTS } from "@/lib/avatars/parts";
import { DressingRoom } from "../layouts/DressingRoom";

const { clear, search, worn } = vi.hoisted(() => ({ worn: { celebration: null as string | null, frame: null as string | null }, clear: vi.fn(), search: { applied: "" } }));
vi.mock("../search/StoreSearchProvider", () => ({ useStoreSearchQuery: () => ({ applied: search.applied, clear }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/flair/api", () => ({ useIdentityLoadout: () => ({ loadout: worn.frame && { title: { equipped: null }, frame: { equipped: { item: worn.frame } } } }) }));
vi.mock("@/features/flair/copy", () => ({ useFlairCopy: () => ({ copy: {}, locale: "en" }) }));
vi.mock("@/features/profile/season3/useOwnBestRank", () => ({ useOwnBestRankState: () => ({ best: { tier: "Reserve", rp: 1840, slug: "match", rank: 3 }, known: true }) }));
vi.mock("@/features/profile/season3/ClubMark", () => ({ ClubMark: ({ club }: { club: string }) => <i>{club}</i> }));
vi.mock("@/features/profile/season3/collection/ItemThumb", () => ({ ItemThumb: ({ owner }: { owner: { jersey?: string } }) => <i data-thumb={owner.jersey} /> }));
vi.mock("@/features/season-road/RoadLevelLine", () => ({ RoadLevelLine: () => null }));
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useZoneLocker: () => ({ locker: worn.celebration && { enabled: true, equipped: { celebration: worn.celebration } } }) }));
vi.mock("@/stores/auth.store", () => { const state = { status: "authenticated", user: { id: "u1", nickname: "Nino", country: "GE", favorite_club: "Dila" } }; return { useAuthStore: Object.assign((pick: (s: typeof state) => unknown) => pick(state), { getState: () => state }) }; });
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

it("opens on the shirts with the star outfits next, and shows the toxic tab last, only to who has it or was sent there", () => {
  const present = new Set(["star-outfits", "toxic-celebrations", "toxic-emotes", "celebrations", "tifos", "card-animations", "jerseys", "boots"]);
  const room = (unlisted?: ReadonlySet<string>) => <DressingRoom customization={{}} header={null} counts={{}} present={present} unlisted={unlisted} sections={Object.fromEntries([...present].map((id) => [id, id]))} />;
  const { container, rerender } = render(room(new Set(["toxic"])));
  const tabs = () => [...container.querySelectorAll("[data-store-group]")].map((el) => el.getAttribute("data-store-group"));
  const chips = () => [...container.querySelectorAll("[data-dressing-nav]")].map((el) => el.getAttribute("data-dressing-nav"));
  const section = () => container.querySelector("[data-dressing-section]");
  expect(tabs()).toEqual(["kitBag", "stars", "celebrations"]);
  expect(section()).toHaveTextContent("jerseys");
  expect(chips()).toEqual(["jerseys", "boots"]);
  fireEvent.click(container.querySelector('[data-store-group="stars"]')!);
  expect(section()).toHaveTextContent("star-outfits");
  // One section only: no chips to choose from.
  expect(chips()).toEqual([]);
  // Every animation that is not toxic is together.
  fireEvent.click(container.querySelector('[data-store-group="celebrations"]')!);
  expect(chips()).toEqual(["celebrations", "tifos", "card-animations"]);
  // The old links still open the toxic ones, all in one list with the emotes under it.
  for (const old of ["toxic", "toxic-goals", "toxic-moments", "toxic-emotes"]) {
    act(() => { window.location.hash = "#jerseys"; window.dispatchEvent(new HashChangeEvent("hashchange")); });
    expect(tabs()).toHaveLength(3);
    act(() => { window.location.hash = `#${old}`; window.dispatchEvent(new HashChangeEvent("hashchange")); });
    expect(section()).toHaveTextContent("toxic-celebrationstoxic-emotes");
    expect(tabs()).toEqual(["kitBag", "stars", "celebrations", "toxic"]);
  }
  window.history.replaceState(null, "", "/store");
  rerender(room());
  expect(tabs()).toEqual(["kitBag", "stars", "celebrations", "toxic"]);
});

it("a search looks through every section, the toxic ones with their emotes too", () => {
  search.applied = "clown";
  const present = new Set(["toxic-celebrations", "toxic-emotes", "jerseys", "crates"]);
  const { container } = render(<DressingRoom customization={{}} header={null} counts={{}} present={present} unlisted={new Set(["toxic"])} sections={Object.fromEntries([...present].map((id) => [id, <i key={id}>{id}</i>]))} />);
  expect([...container.querySelectorAll("[data-dressing-section] i")].map((el) => el.textContent)).toEqual(["jerseys", "toxic-celebrations", "toxic-emotes"]);
  search.applied = "";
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

it("the player's own profile stands beside the items: who they are, their rank and what they have on", () => {
  const present = new Set(["jerseys", "boots"]);
  const { container } = render(<DressingRoom customization={{ jersey: "jersey_star_samba_magic_1" }} header={null} counts={{}} present={present} sections={{ jerseys: "jerseys", boots: "boots" }} />);
  const panel = container.querySelector<HTMLElement>("[data-store-profile]")!;
  for (const text of ["playProfile.label", "Nino", "Georgia", "Dila", "1,840 leaderboard.colRP"]) expect(panel).toHaveTextContent(text);
  expect(panel.querySelector("[data-store-profile-link]")).toHaveAttribute("href", "/profile");
  // No hair picked, no celebration known: neither has a tile.
  expect([...panel.querySelectorAll("[data-worn]")].map((el) => el.getAttribute("data-worn"))).toEqual(["jerseys", "shorts", "socks", "boots", "balls", "stadiums"]);
  fireEvent.click(panel.querySelector('[data-worn="boots"]')!);
  expect(window.location.hash).toBe("#boots");
  // Nothing of it in the Store now: shown, not a way there.
  expect(panel.querySelector('[data-worn="socks"]')).toBeDisabled();
  window.history.replaceState(null, "", "/store");
});

it("the celebration is the player's own, and leads to where it is sold: the toxic ones have a section of their own", () => {
  const present = new Set(["celebrations", "toxic-celebrations"]);
  const room = () => <DressingRoom customization={{ jersey: "jersey_star_samba_magic_1" }} header={null} counts={{}} present={present} sections={{ celebrations: "celebrations", "toxic-celebrations": "toxic" }} />;
  worn.celebration = "backflip";
  const { container, unmount } = render(room());
  expect(container.querySelector('[data-worn="celebrations"] [data-thumb]')).toHaveAttribute("data-thumb", "jersey_star_samba_magic_1");
  unmount();
  worn.celebration = "clown";
  const toxic = render(room()).container;
  expect(toxic.querySelector('[data-worn="celebrations"]')).toBeNull();
  fireEvent.click(toxic.querySelector('[data-worn="toxic-celebrations"]')!);
  expect(window.location.hash).toBe("#toxic-celebrations");
  worn.celebration = null;
  window.history.replaceState(null, "", "/store");
});

it("whatever else the player wears is in the list too, each leading to its section", () => {
  const first = (slot: string) => ALL_AVATAR_PARTS.find((part) => part.slot === slot && part.asset)?.id;
  const slots = ["facialHair", "glasses", "headwear", "earwear", "armwear", "wristwear", "facePaint"].filter((slot) => first(slot));
  expect(slots.length).toBeGreaterThan(3);
  worn.frame = "frame_floodlight";
  const ids = [...slots, "frames"];
  const { container } = render(<DressingRoom customization={Object.fromEntries(slots.map((slot) => [slot, first(slot)]))} header={null} counts={{}} present={new Set(ids)} sections={Object.fromEntries(ids.map((id) => [id, id]))} />);
  expect([...container.querySelectorAll("[data-worn]")].map((el) => el.getAttribute("data-worn"))).toEqual([...slots, "shorts", "socks", "boots", "frames", "balls", "stadiums"]);
  for (const id of ids) {
    fireEvent.click(container.querySelector(`[data-worn="${id}"]`)!);
    expect(window.location.hash).toBe(`#${id}`);
  }
  worn.frame = null;
  window.history.replaceState(null, "", "/store");
});
