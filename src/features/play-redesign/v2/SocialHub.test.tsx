import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SocialHub } from "./SocialHub";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("keeps the desktop choice across visits and gives a new lobby its own expanded list", async () => {
  const first = render(<SocialHub />);
  const rail = screen.getByRole("complementary");
  expect(within(rail).getAllByRole("button")[1].getAttribute("aria-label")).toContain("Hosting");
  fireEvent.click(within(rail).getByLabelText("Nika · Online"));
  expect(within(rail).queryByText("Gio")).toBeNull();
  fireEvent.click(within(rail).getByText(/Offline ·/));
  expect(within(rail).getByText("Gio")).toBeTruthy();
  expect(within(rail).queryByText("Nika")).toBeNull();
  fireEvent.change(within(rail).getByLabelText("Find a friend"), { target: { value: "nik" } });
  expect(within(rail).getByText("Nika")).toBeTruthy();
  expect(within(rail).queryByText("Gio")).toBeNull();
  first.unmount();
  render(<SocialHub />);
  fireEvent.click(await screen.findByLabelText("Collapse friends"));
  fireEvent.click(screen.getByText("Create / Join"));
  const visibility = screen.getByRole("switch", { name: "Public room" });
  expect(visibility).not.toBeChecked();
  fireEvent.click(visibility);
  expect(screen.getByText("Anyone can find this room.")).toBeTruthy();
  fireEvent.click(screen.getByText("Create lobby"));
  expect(screen.getByText(/Your public lobby/)).toBeTruthy();
  expect(screen.getByLabelText("Collapse friends")).toBeTruthy();
  fireEvent.click(screen.getByText("Leave lobby"));
  expect(screen.getByLabelText(/Expand friends/)).toBeTruthy();
});

it("opens from the mobile header and dismisses with a right swipe", async () => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  render(<><span id="qb-mobile-friends" /><SocialHub /></>);
  fireEvent.click(await screen.findByLabelText(/^Friends, 4 online/));
  const panel = screen.getByRole("dialog");
  fireEvent.touchStart(panel, { touches: [{ clientX: 20, clientY: 60 }] });
  fireEvent.touchEnd(panel, { changedTouches: [{ clientX: 130, clientY: 68 }] });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("joins or invites directly from a dock entry", () => {
  render(<SocialHub />);
  const rail = screen.getByRole("complementary");
  expect(within(rail).queryByRole("combobox")).toBeNull();
  fireEvent.click(within(rail).getByText("Join"));
  expect(screen.getByText(/Mariam’s public lobby/)).toBeTruthy();
  fireEvent.click(screen.getByText("Leave lobby"));
  fireEvent.click(within(rail).getAllByText("Invite")[0]);
  fireEvent.change(screen.getByLabelText("Lobby game"), { target: { value: "3" } });
  expect(screen.getByText(/1\/4 players/)).toBeTruthy();
  expect(screen.getByText(/Nika · Invite sent/)).toBeTruthy();
});

it("filters full rooms and joins by room code", () => {
  render(<SocialHub />);
  expect(screen.queryByText("Transfer Club")).toBeNull();
  const seats = within(screen.getByRole("group", { name: "Elite Champions teammates" }));
  expect(seats.getAllByRole("button")).toHaveLength(3);
  expect(seats.getByLabelText("View Luka")).toBeTruthy();
  expect(seats.queryByLabelText("View Leo10")).toBeNull();
  fireEvent.click(screen.getByText("All"));
  expect(screen.getByText("Transfer Club")).toBeTruthy();
  expect(screen.getByText(/10\/10/)).toBeTruthy();
  expect(screen.getByText("Full")).toBeDisabled();
  expect(within(screen.getByLabelText("Transfer Club teammates")).getAllByRole("button")).toHaveLength(9);
  fireEvent.change(screen.getByLabelText("Search rooms"), { target: { value: "rpff7h" } });
  expect(screen.queryByText("Transfer Club")).toBeNull();
  expect(screen.getByText("Elite Champions")).toBeTruthy();
  fireEvent.click(screen.getByText("Create / Join"));
  expect(screen.getByText("Join lobby")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Room code"), { target: { value: "rpff7h" } });
  fireEvent.click(screen.getByText("Join lobby"));
  expect(screen.getByText(/Leo10’s public lobby.*5\/10/)).toBeTruthy();
});

it("keeps messages separate for each friend while browsing", () => {
  render(<SocialHub />);
  fireEvent.click(screen.getByLabelText(/Expand friends/));
  fireEvent.click(screen.getByLabelText("Chat with Nika"));
  const panel = within(screen.getByRole("complementary"));
  expect(panel.queryByRole("textbox")).toBeNull();
  expect(panel.queryByLabelText("Send message")).toBeNull();
  fireEvent.click(panel.getByText("⚽"));
  fireEvent.click(panel.getByText("One more?"));
  expect(panel.getByRole("log").textContent).toBe("⚽One more?");
  expect(screen.getByText("Elite Champions")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Back to friends"));
  fireEvent.click(screen.getByLabelText("Chat with Mariam"));
  expect(panel.getByRole("log").textContent).toBe("Say hello to Mariam");
});

it("groups requests and friends and lets you challenge an accepted friend", () => {
  render(<SocialHub />);
  fireEvent.click(screen.getByLabelText("Find players"));
  screen.getByRole("button", { name: "Friends (6)", expanded: false });
  expect(screen.queryByText("2985 RP")).toBeNull();
  const search = screen.getByLabelText("Search by username");
  fireEvent.change(search, { target: { value: "nika" } });
  expect(screen.getByText("2985 RP")).toBeTruthy();
  fireEvent.change(search, { target: { value: "" } });
  expect(screen.queryByText("2985 RP")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Friends (6)", expanded: false }));
  expect(screen.getByText("2985 RP")).toBeTruthy();
  fireEvent.click(screen.getAllByText("Accept request")[0]);
  expect(screen.getByText("Friends (7)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Friends (7)", expanded: true }));
  expect(screen.queryByLabelText("Challenge Gabi")).toBeNull();
  fireEvent.click(screen.getByText("Friends (7)"));
  fireEvent.click(screen.getByLabelText("Challenge Gabi"));
  expect(screen.getByText(/Gabi · Invite sent/)).toBeTruthy();
});

it("shows the hosted game and prevents joining a full friend's lobby", () => {
  render(<SocialHub />);
  fireEvent.click(screen.getByLabelText("Find players"));
  fireEvent.click(screen.getAllByText("Accept request")[1]);
  fireEvent.click(screen.getByLabelText(/Expand friends/));
  const panel = within(screen.getByRole("complementary"));
  expect(panel.getByText(/Hosting Auction/)).toBeTruthy();
  expect(panel.getByText("Full")).toBeDisabled();
  fireEvent.click(panel.getByLabelText("Chat with Kakha"));
  expect(panel.getByText("Hosting Auction")).toBeTruthy();
});
