import type { AnchorHTMLAttributes } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ prefetch, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }) => <a {...props} data-prefetch={String(prefetch)} /> }));

import { CampaignTrackedLink } from "@/features/campaign-quiz/CampaignTrackedLink";
import { SiteFooter } from "../SiteFooter";

// Every link on screen that preloads is one server render per visit, whether or not it is opened.
describe("links nobody asked for yet do not preload", () => {
  it("quiz cards", () => {
    render(<CampaignTrackedLink fromSlug="a" targetSlug="b" href="/en/quizzes/b">Quiz</CampaignTrackedLink>);
    expect(screen.getByRole("link")).toHaveAttribute("data-prefetch", "false");
  });

  it("the footer", () => {
    const { container } = render(<SiteFooter />);
    const internal = [...container.querySelectorAll("a[data-prefetch]")];
    expect(internal.length).toBeGreaterThan(0);
    expect(internal.filter((a) => a.getAttribute("data-prefetch") !== "false")).toEqual([]);
  });
});
