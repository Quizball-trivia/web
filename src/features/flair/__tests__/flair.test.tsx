import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { BadgeMedal } from "../BadgeMedal";
import { FRAME_PRICE, STORE_FRAMES } from "../catalog";
import { FLAIR_COPY } from "../copy/all";
import { frameSrc } from "../art/StoreFrames";
import { seasonFrameUri, wlFrameUri } from "../art/flatFrames";
import { MatchFlairCard, ProfileFlairCard, RowFlairAvatar } from "../FlairCards";
import { FlairFrame, type FrameRef } from "../FlairFrame";
import { FIGURE_RATIO } from "@/components/AvatarFigure";
import { figureBox, frameWindow } from "../FrameWindowFigure";
import { PlayerTitle } from "../PlayerTitle";
import { FlairLab } from "../proto/FlairLab";
import { MotionCtx } from "../proto/labKit";
import { LOOKS, seasonFrame, wlFrame } from "../proto/fixtures";
import { applyCard, drawPack, entriesOf, initialAlbum, pickMissing } from "../proto/panini/album";
import { FALLBACK, type PaniniData } from "../proto/panini/data";
import { PickSheet } from "../proto/panini/PackOpening";
import { PaniniSection } from "../proto/panini/PaniniSection";

let observed: ((entries: { isIntersecting: boolean }[]) => void)[] = [];

beforeEach(() => {
  observed = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        observed.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve(null) })));
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("flair frames", () => {
  it("draws every store frame without a stamp", () => {
    for (const f of STORE_FRAMES) {
      const { container, unmount } = render(<FlairFrame frame={{ kind: "store", id: f.id }} words animate />);
      const root = container.querySelector(`[data-flair-frame="${f.id}"]`);
      expect(root).not.toBeNull();
      expect(root?.hasAttribute("data-earned")).toBe(false);
      expect(container.querySelector("[data-flair-stamp]")).toBeNull();
      unmount();
    }
  });

  it("prices every rarity, Starter to Legendary, and animates only Epic and Legendary", () => {
    expect(FRAME_PRICE).toEqual({ starter: 600, common: 1500, rare: 3000, epic: 5000, legendary: 8000 });
    expect(STORE_FRAMES.filter((f) => f.rarity === "starter").length).toBeGreaterThanOrEqual(1);
    for (const f of STORE_FRAMES) {
      expect(f.price).toBe(FRAME_PRICE[f.rarity]);
      expect(f.animated).toBe(f.rarity === "epic" || f.rarity === "legendary");
    }
  });

  it("gives each country with a frame one Rare or Epic story frame, plus World, two Starters and the club direction", () => {
    const countries = STORE_FRAMES.filter((f) => f.group === "country" && !f.series);
    expect(countries.map((f) => f.country).filter(Boolean).sort()).toEqual(["AR", "BR", "ES", "FR", "GB-ENG", "GE", "GR", "MX", "TR"]);
    expect(countries.some((f) => !f.country)).toBe(true);
    for (const f of countries) {
      expect(["rare", "epic"]).toContain(f.rarity);
      expect(f.idea.length).toBeGreaterThan(30);
    }
    expect(STORE_FRAMES.filter((f) => f.group === "starter").every((f) => f.price === 600)).toBe(true);
    expect(STORE_FRAMES.filter((f) => f.group === "club").length).toBe(3);
  });

  it("Home Kit series: one recipe, our countries (never Russia or Germany), Common to Epic, named in every language", () => {
    const kits = STORE_FRAMES.filter((f) => f.series === "kit");
    expect(kits.length).toBeGreaterThanOrEqual(8);
    expect(kits.length).toBeLessThanOrEqual(12);
    const codes = kits.map((f) => f.country);
    expect(new Set(codes).size).toBe(kits.length);
    expect(codes).not.toContain("RU");
    expect(codes).not.toContain("DE");
    for (const f of kits) {
      expect(["common", "rare", "epic"]).toContain(f.rarity);
      expect(f.id.startsWith("frame_kit_")).toBe(true);
      for (const copy of Object.values(FLAIR_COPY)) {
        const local = (copy.kitFrames as Record<string, { name: string; idea: string }>)[f.id];
        expect(local?.name, f.id).toBeTruthy();
        expect(local?.idea.length, f.id).toBeGreaterThan(20);
      }
    }
    expect(Object.keys(FLAIR_COPY.en.kitFrames).sort()).toEqual(kits.map((f) => f.id).sort());
  });

  it("describes every other store frame in each language's own words", () => {
    const others = STORE_FRAMES.filter((f) => f.series !== "kit");
    for (const [locale, copy] of Object.entries(FLAIR_COPY)) {
      const ideas = copy.frameIdeas as Record<string, string>;
      expect(Object.keys(ideas).sort(), locale).toEqual(others.map((f) => f.id).sort());
      for (const f of others) {
        if (locale === "en") expect(ideas[f.id]).toBe(f.idea);
        else expect(ideas[f.id], `${locale} ${f.id}`).not.toBe(f.idea);
      }
    }
  });

  it("builds every frame drawing as a well-formed SVG image, card and row", () => {
    const uris = [
      ...STORE_FRAMES.flatMap((f) => [frameSrc(f.id, "card"), frameSrc(f.id, "row"), frameSrc(f.id, "card", true)]),
      ...(["gold", "silver", "bronze"] as const).flatMap((m) => [wlFrameUri(m, "card"), wlFrameUri(m, "row"), seasonFrameUri(m, "card"), seasonFrameUri(m, "row")]),
    ];
    for (const u of uris) {
      expect(u.startsWith("data:image/svg+xml;utf8,")).toBe(true);
      const svg = decodeURIComponent(u.slice("data:image/svg+xml;utf8,".length));
      expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 200 320"/);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")).toBeNull();
    }
  });

  it("loads the bold row drawing in rows and the card drawing on cards", () => {
    const row = render(<RowFlairAvatar frame={{ kind: "store", id: "frame_brazil" }} customization={LOOKS.green} />);
    expect(row.container.querySelector("img")?.getAttribute("src")).toBe(frameSrc("frame_brazil", "row"));
    const card = render(<FlairFrame frame={{ kind: "store", id: "frame_brazil" }} />);
    expect(card.container.querySelector("img")?.getAttribute("src")).toBe(frameSrc("frame_brazil", "card"));
  });

  it("stands the whole row figure, hair to boots, inside every frame's opening and above its foot decoration", () => {
    const frames: (FrameRef | null)[] = [null, ...STORE_FRAMES.map((f) => ({ kind: "store", id: f.id }) as FrameRef), wlFrame(1), seasonFrame("Captain"),
      { kind: "road", look: "finisher", stamp: "S3" }, { kind: "award", season: 2, look: "champion" }];
    for (const frame of frames) {
      const win = frameWindow(frame);
      const box = figureBox(win);
      const label = frame ? frame.kind + (frame.kind === "store" ? frame.id : "") : "tier";
      const width = box.height * FIGURE_RATIO;
      expect(box.height, label).toBeGreaterThan(150);
      expect(box.height, label).toBeCloseTo(figureBox(frameWindow(null)).height);
      expect(box.left + (width * (1 - 680 / 744)) / 2, label).toBeGreaterThanOrEqual(win.inset);
      expect(box.top + (175 / 1520) * box.height, label).toBeGreaterThan(win.inset);
      expect(box.top + (1480 / 1520) * box.height, label).toBeLessThanOrEqual(win.feet + 0.01);
    }
  });

  it("keeps the profile and match figures at tier size when switching frames", () => {
    const frames: FrameRef[] = [
      { kind: "tier", tier: "Captain" }, { kind: "store", id: "frame_georgia" },
      seasonFrame("Captain"), wlFrame(1), { kind: "award", season: 2, look: "champion" },
      { kind: "road", look: "road", stamp: "S3" },
    ];
    const { container } = render(<>{frames.map((frame, i) => <div key={i}>
      <ProfileFlairCard frame={frame} tier="Captain" rpLabel="1842 RP" customization={LOOKS.green} />
      <MatchFlairCard frame={frame} tier="Captain" rp={1842} name="Player" title={{kind:"prestige", text:"Party Starter"}} customization={LOOKS.green} width={200} />
    </div>)}</>);
    for (const card of container.querySelectorAll('[data-flair-card="profile"]')) {
      expect(card.children[1].classList.contains("w-[60%]")).toBe(true);
      expect(card.querySelector("[data-player-rank]")).toBeNull();
      expect(card.nextElementSibling?.textContent).toContain("1842 RP");
    }
    for (const card of container.querySelectorAll('[data-flair-card="match"]')) {
      expect((card.children[1] as HTMLElement).style.width).toBe("100px");
      expect(card.textContent).toContain("Party Starter");
    }
  });

  it("draws the figure in the opening of the frame it wears", () => {
    const kit = render(<RowFlairAvatar frame={{ kind: "store", id: "frame_kit_peru" }} customization={LOOKS.green} />);
    expect(kit.container.querySelector('[data-frame-figure="store"]')).not.toBeNull();
    const earned = render(<RowFlairAvatar frame={wlFrame(1)} customization={LOOKS.green} />);
    expect(earned.container.querySelector('[data-frame-figure="wl"]')).not.toBeNull();
  });

  it("stamps earned frames with where and what, at card size only", () => {
    const { container } = render(<ProfileFlairCard frame={seasonFrame("Starting11")} tier="Captain" customization={LOOKS.green} />);
    const stamp = container.querySelector("[data-flair-stamp]");
    expect(stamp?.textContent).toContain("S3 · Kick Off");
    expect(stamp?.textContent).toContain("Starting 11");
    const row = render(<RowFlairAvatar frame={wlFrame(1)} customization={LOOKS.green} />);
    expect(row.container.querySelector('[data-earned="true"]')).not.toBeNull();
    expect(row.container.querySelector("[data-flair-stamp]")).toBeNull();
    expect(row.container.querySelector("[data-flair-medal]")).toBeNull();
    expect(container.querySelector("[data-flair-medal]")?.textContent).toBe("S3");
  });

  it("moves only animated store frames at card size, paused until on screen", () => {
    const { container } = render(<FlairFrame frame={{ kind: "store", id: "frame_argentina" }} animate />);
    const root = container.querySelector<HTMLElement>('[data-flair-frame="frame_argentina"]')!;
    expect(root.dataset.animated).toBe("true");
    expect(root.dataset.paused).toBe("true");
    act(() => observed.at(-1)?.([{ isIntersecting: true }]));
    expect(root.dataset.paused).toBe("false");
    expect(root.querySelector("img")?.getAttribute("src")).toBe(frameSrc("frame_argentina", "card", true));
    const still = render(<FlairFrame frame={{ kind: "store", id: "frame_spain" }} animate />);
    expect(still.container.querySelector("[data-animated]")).toBeNull();
    const row = render(<RowFlairAvatar frame={{ kind: "store", id: "frame_argentina" }} customization={LOOKS.green} />);
    expect(row.container.querySelector("[data-animated]")).toBeNull();
    const off = render(<FlairFrame frame={{ kind: "store", id: "frame_argentina" }} />);
    expect(off.container.querySelector("img")?.getAttribute("src")).toBe(frameSrc("frame_argentina", "card"));
  });
});

describe("titles and badges", () => {
  it("gives every earned title a seal in its metal", () => {
    const gold = render(<PlayerTitle title={{ kind: "prestige", text: "Never Over" }} />);
    expect(gold.container.querySelector('[data-gold-mark][data-seal="gold"]')).not.toBeNull();
    const bronze = render(<PlayerTitle title={{ text: "Party Starter", seal: "bronze" }} />);
    expect(bronze.container.querySelector('[data-seal="bronze"]')).not.toBeNull();
    expect(bronze.container.textContent).toContain("Party Starter");
  });

  it("shows grade, locked state and the match-card badge", () => {
    const { container } = render(<BadgeMedal art={{ glyph: "onfire" }} grade="gold" locked label="On Fire 100" />);
    const medal = container.querySelector('[data-badge-grade="gold"]');
    expect(medal?.getAttribute("data-locked")).toBe("true");
    expect(medal?.getAttribute("aria-label")).toBe("On Fire 100, gold, locked");
    // Locked shows the bronze art in greys.
    expect(medal?.querySelector("img")?.getAttribute("src")).toBe("/assets/flair/badge-art/onfire-bronze.webp");
    const gold = render(<BadgeMedal art={{ glyph: "perfect" }} grade="gold" size={64} />);
    expect(gold.container.querySelector("img")?.getAttribute("src")).toBe("/assets/flair/badge-art/perfect-gold.webp");
    const tiny = render(<BadgeMedal art={{ glyph: "comeback" }} grade="silver" size={18} tiny />);
    expect(tiny.container.querySelector("img")?.getAttribute("sizes")).toBe("18px");
    const classic = render(<BadgeMedal art={{ classic: "clean_sheet" }} grade="single" />);
    expect(classic.container.querySelector('[data-badge-art="clean_sheet"] img')?.getAttribute("src")).toBe("/assets/flair/badge-art/clean_sheet.webp");
    const card = render(
      <MatchFlairCard frame={seasonFrame("Captain")} tier="Captain" rp={1900} name="KAI" title={{ kind: "prestige", text: "Never Over" }} badge={{ art: { glyph: "comeback" }, grade: "silver", name: "Comeback" }} customization={LOOKS.blue} width={150} />,
    );
    expect(card.container.querySelector('[data-match-badge] [aria-label="Comeback, silver"]')).not.toBeNull();
    expect(card.container.querySelector('[aria-label="Earned frame, S3 · Kick Off, Captain"]')).not.toBeNull();
    expect(card.container.textContent).toContain("Earned title: Never Over");
  });
});

describe("/dev/flair", () => {
  it("renders every section", async () => {
    const { container } = render(<FlairLab />);
    await waitFor(() => {
      expect(container.querySelector('[data-section="panini"]')?.textContent).toContain("Local art not present");
    });
    for (const id of ["store-frames", "earned-frames", "badges", "titles", "mockups", "mock-profile", "mock-vs", "mock-store", "mock-cabinet", "concepts", "panini"]) {
      expect(container.querySelector(`[data-section="${id}"]`), id).not.toBeNull();
    }
    // Titles are earned only (owner 2026-11-30): no title pack is ever shown.
    expect(container.querySelectorAll("[data-title-pack]").length).toBe(0);
    expect(container.querySelectorAll("[data-concept]").length).toBeGreaterThanOrEqual(8);
    expect(container.querySelectorAll("[data-concepts=\"previous-round\"] [data-prev]").length).toBe(16);
    expect(container.querySelectorAll("[data-frame-group]").length).toBe(3);
  }, 15_000);
});

/** A local-data pack in the shape of public/dev-data/flair-panini/panini.json, invented for the test. */
const LOCAL: PaniniData = {
  ...FALLBACK,
  pages: FALLBACK.pages.map((p, i) => (i === 0 ? { ...p, name: "Testland", title: "Testland: Invented Nights", stickers: p.stickers.map((st, j) => (j === 3 ? { ...st, title: "The Invented Final", art: { a: "x-a.webp" }, style: "a" as const } : st)) } : p)),
};

describe("/dev/flair Panini stickers", () => {
  it("falls back to invented pages and says the local art is missing", async () => {
    render(<PaniniSection />);
    expect(await screen.findByText(/Local art not present/)).toBeTruthy();
    const container = document.body;
    for (const id of ["panini-anatomy", "panini-styles", "panini-album", "panini-pack", "panini-points", "panini-profile", "panini-vs", "panini-share"]) {
      expect(container.querySelector(`[data-section="${id}"]`), id).not.toBeNull();
    }
    expect(container.querySelectorAll('[data-album-page] [data-slot]').length).toBe(9);
    expect(container.querySelector("[data-album-meter]")?.textContent).toContain(`${FALLBACK.demo.owned.length} / ${FALLBACK.album.total}`);
    expect(container.querySelector("[data-sticker] img")).toBeNull();
  });

  it("renders the local dev-data pack when it is there", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(LOCAL) })));
    render(<PaniniSection />);
    expect(await screen.findByText("Testland: Invented Nights")).toBeTruthy();
    expect(document.querySelector("[data-panini-fallback]")).toBeNull();
    expect(document.querySelector('img[src="/dev-data/flair-panini/thumb/x-a.webp"]')).not.toBeNull();
  });

  it("opens the scripted packs: doubles become points, an all-doubles pack swaps one in, pack 3 adds an Extra", () => {
    const all = entriesOf(FALLBACK);
    let a = initialAlbum(FALLBACK);
    const p1 = drawPack(all, a, FALLBACK.demo.home);
    expect(p1.map((c) => c.kind).sort()).toEqual(["double", "double", "new", "new", "new"]);
    a = { ...p1.reduce(applyCard, a), packsOpened: 1 };
    expect(a.points).toBe(FALLBACK.demo.points + 2);
    expect(a.owned.length).toBe(FALLBACK.demo.owned.length + 3);
    const p2 = drawPack(all, a, FALLBACK.demo.home);
    expect(p2.filter((c) => c.kind === "swap").length).toBe(1);
    expect(p2.filter((c) => c.kind === "double").length).toBe(4);
    a = { ...p2.reduce(applyCard, a), packsOpened: 2 };
    const p3 = drawPack(all, a, FALLBACK.demo.home);
    expect(p3.length).toBe(6);
    expect(p3.at(-1)?.kind).toBe("extra");
    const missing = all.find((e) => !a.owned.includes(e.sticker.num))!.sticker.num;
    const picked = pickMissing(a, missing);
    expect(picked.owned).toContain(missing);
    expect(picked.points).toBe(a.points - 5);
    expect(pickMissing({ ...a, points: 4 }, missing)).toEqual({ ...a, points: 4 });
  });

  it("opens a pack at once with motion off and fills the points bar", async () => {
    // Only the sticker section, under the lab's motion switch turned off: the whole lab is too heavy for a loaded CI run.
    const { container } = render(<MotionCtx.Provider value={false}><PaniniSection /></MotionCtx.Provider>);
    await screen.findByText(/Local art not present/);
    fireEvent.click(container.querySelector("[data-open-pack]")!);
    await waitFor(() => expect(container.querySelectorAll('[data-pack-card][data-shown="true"]').length).toBe(5));
    expect(container.querySelector("[data-points]")?.getAttribute("data-points")).toBe(String(FALLBACK.demo.points + 2));
    fireEvent.click(container.querySelector("[data-open-pick]")!);
    expect(document.querySelector("[data-pick-sheet]")).not.toBeNull();
  });

  it("locks the pick sheet while a pack is opening", async () => {
    const { container } = render(<PaniniSection />);
    await screen.findByText(/Local art not present/);
    fireEvent.click(container.querySelector("[data-open-pack]")!);
    const pick = container.querySelector<HTMLButtonElement>("[data-open-pick]")!;
    expect(pick.disabled).toBe(true);
    expect(pick.textContent).toBe("Finish the pack first");
  });

  it("drops a chosen slot from the pick sheet once that sticker is owned", () => {
    const all = entriesOf(FALLBACK);
    const album = { ...initialAlbum(FALLBACK), points: 7 };
    const props = { open: true, onClose: () => undefined, data: FALLBACK, all, onConfirm: vi.fn() };
    const { rerender } = render(<PickSheet {...props} album={album} />);
    const target = all.find((e) => e.page.code === FALLBACK.demo.home && !album.owned.includes(e.sticker.num))!.sticker;
    fireEvent.click(screen.getByRole("button", { name: `${target.num}, ${target.title}` }));
    const confirm = () => document.querySelector<HTMLButtonElement>("[data-confirm-pick]")!;
    expect(confirm().disabled).toBe(false);
    rerender(<PickSheet {...props} album={{ ...album, owned: [...album.owned, target.num] }} />);
    expect(confirm().disabled).toBe(true);
  });
});
