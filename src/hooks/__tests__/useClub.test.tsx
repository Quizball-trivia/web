import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { fanClubsNow, needsFanClubs } from "@/lib/clubs";
import { useBoardClub, useClub } from "../useClub";

function Club({ value }: { value: string | null }) {
  const club = useClub(value);
  const board = useBoardClub(value);
  return <p>{`${club?.id ?? "none"} ${board?.id ?? "none"}`}</p>;
}

it("fetches the clubs without a crest only for a player who may have one", async () => {
  const { rerender } = render(<Club value="FC Barcelona" />);
  expect(screen.getByText("fc-barcelona fc-barcelona")).toBeInTheDocument();
  rerender(<Club value={null} />);
  expect(screen.getByText("none none")).toBeInTheDocument();
  expect(needsFanClubs("Rustavi")).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(fanClubsNow()).toBeNull();

  rerender(<Club value="Rustavi" />);
  expect(screen.getByText("none none")).toBeInTheDocument();
  expect(await screen.findByText("rustavi rustavi")).toBeInTheDocument();
  rerender(<Club value="El Mokawloon" />);
  expect(screen.getByText("wl-el-mokawloon wl-al-mokawloon")).toBeInTheDocument();
});
