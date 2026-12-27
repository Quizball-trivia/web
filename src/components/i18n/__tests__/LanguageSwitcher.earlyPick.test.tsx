import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "../LanguageSwitcher";
import type { LanguageHref } from "../languageHref";

const loader = vi.hoisted(() => ({ loaded: undefined as unknown, load: vi.fn() }));
vi.mock("../languageHref", () => ({ peekLanguageHref: () => loader.loaded, loadLanguageHref: loader.load }));
const navigation = vi.hoisted(() => ({ pathname: "/en/about", push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname, useRouter: () => ({ push: navigation.push }), useSearchParams: () => new URLSearchParams() }));

const href: LanguageHref = (path, _query, code) => path.replace("/en", `/${code}`);
const savedLocale = () => localStorage.getItem("quizball_locale");
const assign = vi.fn();
let settle: { arrive: () => Promise<void>; fail: () => Promise<void> };

beforeEach(() => {
  navigation.pathname = "/en/about";
  localStorage.clear();
  assign.mockReset();
  navigation.push.mockReset();
  vi.stubGlobal("location", { ...window.location, href: window.location.href, assign });
  loader.loaded = undefined;
  let resolve: (value: LanguageHref) => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<LanguageHref>((yes, no) => { resolve = yes; reject = no; });
  loader.load.mockReset().mockReturnValue(promise);
  settle = {
    arrive: () => act(async () => { loader.loaded = href; resolve(href); }),
    fail: () => act(async () => { reject(new Error("offline")); }),
  };
});
afterEach(() => { vi.unstubAllGlobals(); });

async function openMenu() {
  screen.getByRole("button", { name: /current language: english/i }).focus();
  await userEvent.setup().keyboard("{Enter}");
  return screen.findByRole("menuitem", { name: /español/i });
}

describe("a pick made before the page addresses have loaded", () => {
  it("reaches the languages by keyboard at once, then goes to the same page", async () => {
    render(<LanguageSwitcher locale="en" />);
    const item = await openMenu();
    expect(screen.getByRole("menuitem", { name: /english/i })).toHaveFocus();
    fireEvent.click(item);
    expect(item).toHaveAttribute("aria-busy", "true");
    expect(savedLocale()).toBeNull();
    await settle.arrive();
    expect(navigation.push).toHaveBeenCalledExactlyOnceWith("/es/about");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(savedLocale()).toBe(JSON.stringify("es"));
  });

  it("keeps only the last of two picks", async () => {
    render(<LanguageSwitcher locale="en" />);
    fireEvent.click(await openMenu());
    fireEvent.click(screen.getByRole("menuitem", { name: /deutsch/i }));
    await settle.arrive();
    expect(navigation.push).toHaveBeenCalledExactlyOnceWith("/de/about");
  });

  it("leaves no loading mark behind after picking the current language", async () => {
    render(<LanguageSwitcher locale="en" />);
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /english/i }));
    await settle.arrive();
    await openMenu();
    expect(screen.getByRole("menuitem", { name: /english/i })).not.toHaveAttribute("aria-busy");
  });

  it("is dropped when the menu is closed", async () => {
    render(<LanguageSwitcher locale="en" />);
    fireEvent.click(await openMenu());
    await userEvent.setup().keyboard("{Escape}");
    await settle.arrive();
    expect(navigation.push).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
    expect(savedLocale()).toBeNull();
    const reopened = await openMenu();
    expect(reopened).toHaveAttribute("href", "/es/about");
    expect(reopened).not.toHaveAttribute("aria-busy");
  });

  it("is dropped when the visitor leaves the page", async () => {
    const view = render(<LanguageSwitcher locale="en" />);
    const item = await openMenu();
    fireEvent.click(item);
    navigation.pathname = "/en/terms";
    view.rerender(<LanguageSwitcher locale="en" />);
    expect(item).not.toHaveAttribute("aria-busy");
    await settle.arrive();
    expect(navigation.push).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it("goes to that language's home page when the addresses cannot load", async () => {
    render(<LanguageSwitcher locale="en" />);
    fireEvent.click(await openMenu());
    await settle.fail();
    expect(assign).toHaveBeenCalledExactlyOnceWith("/es");
    expect(savedLocale()).toBe(JSON.stringify("es"));
  });

  it("loads them by itself when it starts open", async () => {
    render(<LanguageSwitcher locale="en" initialOpen />);
    await settle.arrive();
    expect(await screen.findByRole("menuitem", { name: /español/i })).toHaveAttribute("href", "/es/about");
  });
});
