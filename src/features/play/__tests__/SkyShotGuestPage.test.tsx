import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { SkyShotGuestPage } from "../season3/gamePage/SkyShotGuestPage";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "ka", t: (key: string) => key }) }));
vi.mock("@/features/marketing/public/PublicCards", () => ({ PublicPageFrame: ({ children }: React.PropsWithChildren) => children }));
vi.mock("@/features/marketing/public/PublicLinks", () => ({ SignInLink: () => null }));
vi.mock("@/features/marketing/public/HowToPlay", () => ({ HowToPlay: () => null }));
vi.mock("../season3/GameplayPreview", () => ({ GameDetailPreview: () => null }));
vi.mock("../season3/gamePage/SkyShotDailyBoard", () => ({ SkyShotDailyBoard: () => null }));

it("carries the displayed guest language into Longshot when Play is clicked", () => {
  const save = vi.spyOn(storage, "set").mockImplementation(() => {});
  render(<SkyShotGuestPage card={{
    slug: "sky-shot", title: "Longshot", description: "", kind: "quiz", group: "page",
    isNew: true, dailyDone: false, dailyCoins: null, searchTexts: [],
  }} />);
  expect(save).not.toHaveBeenCalled();
  const play = screen.getByRole("link", { name: "playSeason3.gamePage.daily" });
  expect(play).toHaveAttribute("href", "/sky-shot");
  play.addEventListener("click", event => event.preventDefault());
  fireEvent.click(play);
  expect(save).toHaveBeenCalledWith(STORAGE_KEYS.LOCALE, "ka");
  save.mockRestore();
});
