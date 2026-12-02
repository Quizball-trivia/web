import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Flair } from "../api";

vi.mock("@/lib/config", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/config")>()), SEASON_3_ENABLED: false }));

const { SeatFlairAvatar, SeatFlairTitle } = await import("../SeatFlair");

const FRAMED: Flair = {
  frame: { item: "frame_chalk", kind: "store", stamp: null },
  title: { id: "hat_trick_hero", seal: "bronze", params: {}, validUntil: null },
  pins: [],
};

describe("seat flair (Season 3 off)", () => {
  afterEach(cleanup);

  it("draws exactly what the surface drew before: its own avatar, no frame, no title", () => {
    render(
      <>
        <SeatFlairAvatar customization={{ skin: "s2", frame: "frame_wl_champion" }} flair={FRAMED} width={46} fallback={<div data-testid="fallback" />} />
        <SeatFlairTitle flair={FRAMED} />
      </>,
    );
    expect(screen.getByTestId("fallback")).toBeInTheDocument();
    expect(document.querySelector("[data-flair-frame]")).toBeNull();
    expect(document.querySelector("[data-title-kind]")).toBeNull();
  });
});
