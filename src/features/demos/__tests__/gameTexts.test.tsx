import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "/es" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

import { LocaleProvider } from "@/contexts/LocaleContext";
import { useFlairCopy } from "@/features/flair/copy";
import { FLAIR_COPY } from "@/features/flair/copy/all";
import { dictionaries } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locale-config";
import { ALL_DEMO_MODES, findDemoMode, modeText } from "../demoModes";
import { ALL_GAME_TEXTS } from "../texts/all";
import { useGameTexts } from "../useGameTexts";

const minuto = findDemoMode("minuto")!;
function Names() {
  const { copy } = useFlairCopy();
  return <p data-testid="names">{modeText(minuto, useGameTexts()).title} | {JSON.stringify(copy)}</p>;
}
const page = (locale: Locale) => <LocaleProvider initialLocale={locale} initialMessages={dictionaries[locale]}><Names /></LocaleProvider>;
const expected = (locale: Locale) => `${locale === "en" ? minuto.title : ALL_GAME_TEXTS[locale].minuto!.title} | ${JSON.stringify(FLAIR_COPY[locale])}`;

beforeEach(() => { document.body.innerHTML = ""; });

describe("game texts", () => {
  it("belong to a game that exists and are never empty", () => {
    const slugs = new Set(ALL_DEMO_MODES.map((mode) => mode.slug));
    for (const [locale, texts] of Object.entries(ALL_GAME_TEXTS)) {
      for (const [slug, text] of Object.entries(texts)) {
        expect(slugs.has(slug), `${locale} ${slug}`).toBe(true);
        for (const value of Object.values(text!)) expect(value.trim(), `${locale} ${slug}`).not.toBe("");
      }
    }
  });

  it.each(Object.keys(dictionaries) as Locale[])("%s: game names and badge texts are in the server's page and hydrate unchanged", async (locale) => {
    route.pathname = `/${locale}`;
    const container = document.createElement("div");
    container.innerHTML = renderToString(page(locale));
    expect(container.textContent).toBe(expected(locale));
    document.body.append(container);
    const onRecoverableError = vi.fn();
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => { root = hydrateRoot(container, page(locale), { onRecoverableError }); });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.textContent).toBe(expected(locale));
    act(() => root.unmount());
  });

  it("follow the language on screen", async () => {
    route.pathname = "/es";
    const view = render(page("es"));
    expect(screen.getByTestId("names").textContent).toBe(expected("es"));
    route.pathname = "/ka";
    view.rerender(page("es"));
    await vi.waitFor(() => expect(screen.getByTestId("names").textContent).toBe(expected("ka")));
  });
});
