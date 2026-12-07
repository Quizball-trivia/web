import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

describe("buscaminas routing", () => {
  it("permanently moves the old Spanish Trivia Mines URL to Buscaminas futbolero, keeping the query", async () => {
    const response = await middleware(new NextRequest("https://quizball.io/es/juegos-de-futbol/minas-de-trivia?utm_source=google"));
    expect(response.status).toBe(308);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/es/juegos-de-futbol/buscaminas-futbolero");
    expect(new URL(response.headers.get("location")!).searchParams.get("utm_source")).toBe("google");
  });
});
