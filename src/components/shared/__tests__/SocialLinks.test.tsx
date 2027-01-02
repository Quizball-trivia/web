import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiscordButton, SocialLinks } from "../SocialLinks";

describe("community links", () => {
  it("names Discord on its own button", () => {
    render(<DiscordButton />);
    expect(screen.getByRole("link", { name: "Join our Discord" })).toHaveAttribute("href", "https://discord.gg/EFQQYqg2GY");
  });

  it("opens QuizBall's own profiles from the small icons", () => {
    render(<SocialLinks />);
    expect(screen.getAllByRole("link").map((link) => [link.getAttribute("aria-label"), link.getAttribute("href")])).toEqual([
      ["Instagram", "https://www.instagram.com/quizball.io/"],
      // @quizball on TikTok belongs to somebody else.
      ["TikTok", "https://www.tiktok.com/@quizballgeorgia"],
      ["Facebook", "https://www.facebook.com/profile.php?id=61590358770655"],
      ["LinkedIn", "https://www.linkedin.com/company/quizball"],
    ]);
  });
});
