import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import type { PlayerStats } from "@/types/game";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => "/profile", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key, setLocale: () => {} }) }));

import { ProfileWeb } from "../ProfileWeb";

const profile = (isUpdating = false) => (
  <QueryClientProvider client={client}>
    <ProfileWeb player={{ id: "p1", username: "Zorvik", achievements: [] as PlayerStats["achievements"] } as PlayerStats} favoriteClub="Rustavi" isUpdating={isUpdating} />
  </QueryClientProvider>
);
const client = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
const pencil = () => screen.getByRole("button", { name: "profileScreen.editFavoriteClub" });

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
});

it("gives the keyboard back to the pencil when the club picker is closed, also while the choice is saved", async () => {
  const { rerender } = render(profile());
  expect(pencil()).not.toHaveFocus();
  await userEvent.click(pencil());
  await screen.findByRole("dialog");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(pencil()).toHaveFocus());

  await userEvent.click(pencil());
  await userEvent.click(await screen.findByRole("button", { name: "onboarding.noClub" }));
  rerender(profile(true));
  await waitFor(() => expect(pencil()).toHaveFocus());
});
