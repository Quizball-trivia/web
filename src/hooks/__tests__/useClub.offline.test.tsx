import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { fanClubsNow } from "@/lib/clubs";
import { useClub } from "../useClub";

const tries = vi.hoisted(() => ({ count: 0 }));
vi.doMock("@/lib/fanClubs", () => { tries.count += 1; throw new Error("offline"); });

const Club = ({ value }: { value: string }) => <p>{useClub(value)?.id ?? "none"}</p>;
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

it("keeps the old crests without the list, and asks for it again when another club needs it", async () => {
  // Clubs only the registry has: at once, and without asking.
  const { rerender } = render(<Club value="Zlatan F.C." />);
  expect(screen.getByText("zlatan-fc")).toBeInTheDocument();
  rerender(<Club value="wl-el-mokawloon" />);
  expect(screen.getByText("wl-el-mokawloon")).toBeInTheDocument();
  await settle();
  expect(tries.count).toBe(0);

  // An old club that is drawn anew waits for the list, and is itself again when the list does not come.
  rerender(<Club value="Brescia" />);
  expect(screen.getByText("none")).toBeInTheDocument();
  expect(await screen.findByText("wl-brescia")).toBeInTheDocument();
  expect(tries.count).toBe(1);
  expect(fanClubsNow()).toBeNull();

  vi.doUnmock("@/lib/fanClubs");
  rerender(<Club value="Rustavi" />);
  expect(await screen.findByText("rustavi")).toBeInTheDocument();
});
