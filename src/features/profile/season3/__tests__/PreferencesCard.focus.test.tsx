import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key, setLocale: () => {} }) }));
vi.mock("@/components/i18n/LanguageSwitcher", () => ({ InPlaceLanguageSwitcher: () => null }));
vi.mock("@/features/card-animations/CardAnimationControl", () => ({ CardAnimationControl: () => null }));

import { PreferencesCard } from "../PreferencesCard";

const card = (isUpdating = false, onClubChange = vi.fn()) => (
  <PreferencesCard country={null} favoriteClub="Rustavi" preferredLanguage="en" onClubChange={onClubChange} isUpdating={isUpdating} />
);

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
});

it("gives the keyboard back to the pencil when the picker is closed, also while the choice is saved", async () => {
  const { rerender } = render(card());
  const open = async () => {
    if (!screen.queryByRole("button", { name: "profileScreen.editFavoriteClub" })) await userEvent.click(screen.getByText("profileScreen.preferences"));
    await userEvent.click(screen.getByRole("button", { name: "profileScreen.editFavoriteClub" }));
    await screen.findByRole("dialog");
  };
  await open();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.getByRole("button", { name: "profileScreen.editFavoriteClub" })).toHaveFocus());

  await open();
  await userEvent.click(await screen.findByRole("button", { name: "onboarding.noClub" }));
  rerender(card(true));
  await waitFor(() => expect(screen.getByRole("button", { name: "profileScreen.editFavoriteClub" })).toHaveFocus());
});
