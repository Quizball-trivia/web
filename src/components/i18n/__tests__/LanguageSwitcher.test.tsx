import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "../LanguageSwitcher";

const navigation = vi.hoisted(() => ({ pathname: "/en/about", search: "" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    navigation.pathname = "/en/about";
    navigation.search = "";
  });

  it("preserves query parameters when changing locale", async () => {
    const user = userEvent.setup();
    navigation.search = "ref=campaign&signup=1";
    render(<LanguageSwitcher locale="en" />);

    await user.click(screen.getByRole("button", { name: /current language: english/i }));

    expect(await screen.findByRole("menuitem", { name: /español/i })).toHaveAttribute(
      "href",
      "/es/about?ref=campaign&signup=1",
    );
  });

  it("picking a language drops a pending signup language and saves the choice", async () => {
    localStorage.setItem("quizball_signup_locale", JSON.stringify({ locale: "fr", at: Date.now() }));
    navigation.pathname = "/fr/jeux-de-foot/morpion-foot";
    navigation.search = "";
    const user = userEvent.setup();
    render(<LanguageSwitcher locale="fr" />);
    await user.click(screen.getByRole("button", { name: /current language|langue/i }));
    await user.click(await screen.findByRole("menuitem", { name: /ქართული/i }));
    expect(localStorage.getItem("quizball_signup_locale")).toBeNull();
    expect(localStorage.getItem("quizball_locale")).toBe(JSON.stringify("ka"));
  });
});
