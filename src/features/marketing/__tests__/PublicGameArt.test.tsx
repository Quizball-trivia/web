import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/play-redesign/v2/ArtPanel", () => ({ ArtPanel: ({ slug, ...props }: { slug: string }) => <div data-testid="panel" data-props={JSON.stringify(props)}>{slug}</div> }));
vi.mock("@/features/demos/DemoModeArt", () => ({ DemoModeArt: ({ slug }: { slug: string }) => <div data-testid="banner">{slug}</div> }));

async function load(season3: boolean) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", season3 ? "1" : "");
  return import("../public/PublicGameArt");
}

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe("PublicGameArt", () => {
  it("flag off: every public game keeps its banner", async () => {
    const { PublicGameArt, season3ArtSlug } = await load(false);
    expect(season3ArtSlug("football-treble")).toBeNull();
    render(<PublicGameArt slug="auction" sizes="200px" />);
    expect(screen.getByTestId("banner")).toHaveTextContent("auction");
  });

  it("flag on: the Play page art panel, with renamed slugs mapped", async () => {
    const { PublicGameArt, season3ArtSlug } = await load(true);
    expect(season3ArtSlug("match")).toBe("match");
    expect(season3ArtSlug("dato-falso")).toBe("dato-falso-futbolero");
    expect(season3ArtSlug("daily-missingXi")).toBe("lab-missing-xi");
    render(<PublicGameArt slug="mini-football-grid" sizes="200px" />);
    expect(screen.getByTestId("panel")).toHaveTextContent("mini-football-grid");
  });

  it("flag on: forwards the hero look and priority to the panel", async () => {
    const { PublicGameArt } = await load(true);
    render(<PublicGameArt slug="auction" sizes="436px" priority panel={{ className: "size-full", artClassName: "size-[82%]", sizes: "200px" }} />);
    expect(JSON.parse(screen.getByTestId("panel").dataset.props!)).toEqual({ className: "size-full", artClassName: "size-[82%]", sizes: "200px", priority: true });
  });

  it("flag on: a public game with no new art falls back to its banner", async () => {
    const { PublicGameArt, season3ArtSlug } = await load(true);
    expect(season3ArtSlug("mini-trivia-mines")).toBeNull();
    render(<PublicGameArt slug="mini-trivia-mines" sizes="200px" />);
    expect(screen.getByTestId("banner")).toHaveTextContent("mini-trivia-mines");
  });

  it("flag on: every published public game is listed as having new art or as a known gap", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
    const { PUBLISHED_PUBLIC_GAMES, PUBLIC_GAMES } = await import("@/lib/seo/public-games");
    const { season3ArtSlug } = await import("../public/PublicGameArt");
    const shown = [...PUBLISHED_PUBLIC_GAMES, ...PUBLIC_GAMES.filter((game) => game.card)];
    const missing = [...new Set(shown.filter((game) => !season3ArtSlug(game.artSlug)).map((game) => game.artSlug))].sort();
    expect(missing).toEqual(["daily-clues", "daily-footballLogic", "daily-highLow", "daily-imposter", "mini-road-to-goal", "mini-trivia-mines"]);
  });
});
