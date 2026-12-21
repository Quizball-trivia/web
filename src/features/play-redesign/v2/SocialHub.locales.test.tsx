import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { primeLocaleMessages } from "@/lib/i18n/client-messages";
import { LOCALES, messages } from "@/lib/i18n/messages";
import { SocialHub } from "./SocialHub";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it.each(LOCALES)("renders the friends panel in $code", ({ code }) => {
  vi.stubGlobal("matchMedia", () => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const dictionary = messages[code];
  const copy = dictionary.friendsPanel;
  const tokens = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, text] of Object.entries(messages.en.friendsPanel)) {
    const translated = copy[key as keyof typeof copy];
    expect(translated.trim()).not.toBe("");
    expect(tokens(translated)).toEqual(tokens(text));
  }
  primeLocaleMessages(code, dictionary);
  render(<FixedLocaleProvider locale={code}><SocialHub /></FixedLocaleProvider>);
  const aside = screen.getByRole("complementary", { name: dictionary.socialScreen.friends });
  const panel = within(aside);
  fireEvent.click(panel.getByRole("button", { expanded: false }));
  expect(panel.getByText(copy.requests)).toBeTruthy();
  expect(panel.getByText(dictionary.friendPlay.join)).toBeTruthy();
  expect(panel.getByText(copy.invitation.replace("{name}", "Mariam").replace("{game}", dictionary.playSeason3.quizMatch))).toBeTruthy();
  fireEvent.click(panel.getByText(copy.offline + " · 2"));
  expect(panel.getByText("Gio")).toBeTruthy();
  fireEvent.change(panel.getByLabelText(copy.search), { target: { value: "xyz" } });
  expect(panel.getByText(copy.empty)).toBeTruthy();
  fireEvent.change(panel.getByLabelText(copy.search), { target: { value: "nik" } });
  fireEvent.click(panel.getByLabelText(copy.chat.replace("{name}", "Nika")));
  fireEvent.click(panel.getByText(copy.again, { normalizer: (text) => text.trim() }));
  expect(panel.getByRole("log").textContent).toBe(copy.again);
  fireEvent.click(panel.getByLabelText(copy.back));
  expect(panel.getByLabelText(copy.collapse)).toBeTruthy();
});
