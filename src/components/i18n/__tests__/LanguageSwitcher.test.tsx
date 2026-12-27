import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InPlaceLanguageSwitcher, LanguageSwitcher } from "../LanguageSwitcher";

const navigation = vi.hoisted(() => ({ pathname: "/en/about", search: "" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: vi.fn() }),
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

    const spanish = await screen.findByRole("menuitem", { name: /español/i });
    await waitFor(() => expect(spanish).toHaveAttribute("href", "/es/about?ref=campaign&signup=1"));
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

describe("InPlaceLanguageSwitcher field", () => {
  it("shows the current language by name and picks another with the keyboard, focus back on the field", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<InPlaceLanguageSwitcher variant="field" locale="ka" onSelect={onSelect} />);

    const trigger = screen.getByRole("button", { name: /current language: ქართული/i });
    expect(trigger).toHaveTextContent("ქართული");

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: /ქართული/i })).toHaveAttribute("aria-current", "true");
    screen.getByRole("menuitem", { name: /español/i }).focus();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("es");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("stays closed while disabled (a save is running) but keeps focus", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<InPlaceLanguageSwitcher variant="field" locale="en" onSelect={onSelect} disabled />);
    const trigger = screen.getByRole("button", { name: /current language: english/i });
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    await user.click(trigger);
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("moves between the two columns with Left and Right", async () => {
    const user = userEvent.setup();
    render(<InPlaceLanguageSwitcher locale="en" onSelect={vi.fn()} />);
    screen.getByRole("button", { name: /current language: english/i }).focus();
    await user.keyboard("{Enter}");
    (await screen.findByRole("menuitem", { name: /ქართული/i })).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("menuitem", { name: /français/i })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("menuitem", { name: /français/i })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("menuitem", { name: /ქართული/i })).toHaveFocus();
  });

  it("mirrors the columns and arrow keys in Arabic, and leaves browser shortcuts alone", async () => {
    const user = userEvent.setup();
    render(<InPlaceLanguageSwitcher locale="ar" onSelect={vi.fn()} />);
    screen.getByRole("button", { name: /العربية/ }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toHaveAttribute("dir", "rtl");
    const english = screen.getByRole("menuitem", { name: /english/i });
    english.focus();
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    expect(english).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("menuitem", { name: /deutsch/i })).toHaveFocus();
  });

  it("uses one column for a short list", async () => {
    const user = userEvent.setup();
    render(<InPlaceLanguageSwitcher locale="en" locales={["en", "es", "fr"]} onSelect={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /current language: english/i }));
    const first = await screen.findByRole("menuitem", { name: /english/i });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(first).toHaveFocus();
  });
});
