import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** The Season 2 awards prototype's real winners (/dev/season2-awards), development only, from the gitignored `.dev-data/`. */
export async function GET() {
  if (process.env.NODE_ENV !== "development") return new NextResponse(null, { status: 404 });
  try {
    const body = await readFile(path.join(process.cwd(), ".dev-data", "season2-awards.json"), "utf8");
    return new NextResponse(body, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
