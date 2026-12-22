import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

import { BALL_STYLES, ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { makeBallMaterial, makeToonBallMaterial, createToonGradient } from "@/features/zone-match/zoneMatch3d.balls";
import { tifoScene } from "@/features/zone-match/zoneMatch.tifos";
import { celebrationClip } from "@/features/zone-match/zoneMatch3d.director";
import { CELEBRATION_ITEMS, TIFO_ITEMS, BALL_ITEMS } from "@/features/play-redesign/cosmetics/locker";
import { cardAnimation, playedCardAnimation } from "@/features/card-animations/catalog";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import { ROAD_COPY } from "../copy";
import { FLAIR_COPY } from "@/features/flair/copy/all";
import { RewardFit, rewardName } from "../RoadRewardArt";

const ROAD_BALLS = ["road-ball", "road-ball-live", "season3-road"] as const;

/** The shader chunks applyBallDesign edits, enough to see what a material's design writes into them. */
function compiled(material: { onBeforeCompile: (shader: never, renderer: never) => void }): string {
  const shader = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: "#include <common>\n#include <begin_vertex>",
    fragmentShader: "uniform float uToon;\n#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>",
  };
  material.onBeforeCompile(shader as never, undefined as never);
  return shader.fragmentShader;
}

describe("Road items resolve to real renderers by the id the server equips", () => {
  it("balls: registered for the match and the lab, drawn with the Road's own designs, never on sale", () => {
    for (const id of ROAD_BALLS) {
      expect(BALL_STYLES.some((b) => b.id === id)).toBe(true);
      expect(existsSync(join(process.cwd(), "public", ballImage(id)))).toBe(true);
      expect(BALL_ITEMS.some((i) => i.id === id)).toBe(false);
      const real = makeBallMaterial(id);
      expect(compiled(real)).toContain("roadGold");
      expect(real.customProgramCacheKey()).toBe(`ball-road-${{ "road-ball": "floodlight", "road-ball-live": "comet", "season3-road": "laurel" }[id]}`);
      const steps = createToonGradient();
      expect(compiled(makeToonBallMaterial(id, steps))).toContain("roadGold");
      steps.dispose();
    }
    // A shop ball keeps the shared program.
    expect(makeBallMaterial("classic" as BallStyle).customProgramCacheKey()).toBe("ball");
  });

  it("tifos: the Road's card mosaics play in the crowd, and stay out of the shop's list", () => {
    expect(tifoScene("road-tifo")?.id).toBe("road-rising-star");
    expect(tifoScene("road-tifo-live")?.id).toBe("road-floodlights-on");
    expect(TIFO_ITEMS.some((t) => t.id.startsWith("road-"))).toBe(false);
  });

  it("celebrations: the scorer's own Road move plays, and stays out of the shop's list", () => {
    for (const id of ["road-celebration", "road-celebration-live", "road-finisher-celebration"]) {
      expect(celebrationClip(0, "player", { player: id })).toBe(`celebrate_${id}`);
      expect(CELEBRATION_ITEMS.some((c) => c.id === id)).toBe(false);
    }
  });

  it("card moves: the ids the server equips play the Road's tricks, and are never sold", () => {
    expect(playedCardAnimation("road-card-move")).toBe("rainbow-header");
    expect(playedCardAnimation("road-card-move-gold")).toBe("golden-juggle");
    expect(playedCardAnimation("keepy-ups")).toBe("keepy-ups");
    expect(playedCardAnimation("nebula-twirl")).toBeNull();
    expect(cardAnimation("road-card-move")).toBeNull();
  });

  it("stadium: 'road' draws the Road's own bowl", () => {
    const { container } = render(<div className="relative size-40"><StadiumPicture id="road" /></div>);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("a reward this build has no art for", () => {
  it("renders a plain tile, named by its slot (or its key)", () => {
    const { container } = render(<RewardFit reward={{ kind: "unknown", key: "nebula-scarf", slot: "tifo" }} className="size-20" />);
    expect(container.querySelector("[data-road-unknown-art]")).not.toBeNull();
    expect(rewardName({ kind: "unknown", key: "nebula-scarf", slot: "tifo" }, ROAD_COPY.en, FLAIR_COPY.en, "en")).toBe("Tifo");
    expect(rewardName({ kind: "unknown", key: "mystery-gift", slot: null }, ROAD_COPY.en, FLAIR_COPY.en, "en")).toBe("mystery-gift");
  });
});

vi.mock("../useRoad", async (orig) => ({ ...(await orig<object>()), useRoad: () => roadState }));
let roadState: { road: { level: number } | null } = { road: null };

describe("profile: Road level", () => {
  it("says \"Road level N\" from the server's Road, and nothing while it is off", async () => {
    const { RoadLevelLine } = await import("../RoadLevelLine");
    roadState = { road: { level: 12 } };
    const { container, rerender } = render(<RoadLevelLine />);
    expect(container.textContent).toBe("Road level 12");
    roadState = { road: null };
    rerender(<RoadLevelLine />);
    expect(container.textContent).toBe("");
  });
});
