import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * The 3D Tic Tac Toe lab's real-data pack (/dev/ttt-3d), development only. The pack holds real answers, so it lives in
 * the gitignored `.dev-data/` (never under `public/`, which a build would serve) and this route answers 404 elsewhere.
 */
export async function GET() {
  if (process.env.NODE_ENV !== "development") return new NextResponse(null, { status: 404 });
  try {
    const body = await readFile(path.join(process.cwd(), ".dev-data", "ttt-real.json"), "utf8");
    return new NextResponse(body, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
