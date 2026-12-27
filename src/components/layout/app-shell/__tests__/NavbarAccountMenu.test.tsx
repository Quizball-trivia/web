import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { NavbarAccountMenu } from "../NavbarAccountMenu";

const state = vi.hoisted(() => ({ best: null as { rp: number } | null, hasNew: false, road: null as { level: number } | null, openCollection: vi.fn(), push: vi.fn() }));
vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, unknown>) => (values ? `${key} ${JSON.stringify(values)}` : key) }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: state.push }) }));
vi.mock("@/features/profile/season3/useOwnBestRank", () => ({ useOwnBestRankState: () => ({ best: state.best, known: true }) }));
vi.mock("@/features/season-road/useRoad", () => ({ useRoad: () => ({ road: state.road }) }));
vi.mock("@/features/unlock/newUnlocks", () => ({ useHasNewUnlocks: () => state.hasNew, openOwnCollection: state.openCollection }));

const onRequestLogout = vi.fn();
async function openMenu(variant: "desktop" | "mobile") {
  render(<NavbarAccountMenu variant={variant} username="striker9" level={4} onRequestLogout={onRequestLogout} />);
  await userEvent.click(screen.getByRole("button", { name: /^accountMenu\.open/ }));
  return screen.findByRole("menu");
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { best: null, hasNew: false, road: null });
});

it("offers Profile, Settings and Log out on phones", async () => {
  const menu = await openMenu("mobile");
  expect(menu).toHaveTextContent("striker9");
  // Not placed yet: the level alone, never a placeholder RP.
  expect(menu).toHaveTextContent("playProfile.level 4");
  expect(screen.getByRole("menuitem", { name: "navigation.profile" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "navigation.settings" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("menuitem", { name: "accountMenu.logOut" }));
  expect(onRequestLogout).toHaveBeenCalledTimes(1);
  // The question that follows takes the focus.
  expect(document.querySelector("[data-qb-profile-trigger]")).not.toHaveFocus();
});

it("leaves Settings and the new dot to the sidebar on desktop", async () => {
  state.hasNew = true;
  await openMenu("desktop");
  expect(screen.queryByRole("menuitem", { name: "navigation.settings" })).toBeNull();
  expect(document.querySelector("[data-new-dot]")).toBeNull();
  expect(screen.getByRole("menuitem", { name: "accountMenu.logOut" })).toBeInTheDocument();
});

it("carries the new-unlocks dot on phones, and its Profile entry opens the Collection", async () => {
  state.hasNew = true;
  await openMenu("mobile");
  const button = document.querySelector("[data-qb-profile-trigger]")!;
  expect(button.querySelector("[data-new-dot]")).toBeInTheDocument();
  expect(button).toHaveAttribute("aria-label", "accountMenu.open, profileCollection.collection.newItems");
  await userEvent.click(screen.getByRole("menuitem", { name: /navigation\.profile/ }));
  expect(state.push).toHaveBeenCalledWith("/profile?tab=collection");
  expect(state.openCollection).toHaveBeenCalledTimes(1);
});

it("shows the best Elo of any ranked game and the Season Road level once known", async () => {
  Object.assign(state, { best: { rp: 1240 }, road: { level: 26 } });
  expect(await openMenu("mobile")).toHaveTextContent('accountMenu.levelAndRp {"level":26,"rp":1240}');
});
