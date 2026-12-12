import { NextResponse } from "next/server";
import { getCurrentTheme } from "@/lib/themeServer";

export const dynamic = "force-dynamic";

/** Public current theme (v7) — used by the admin Theme panel to load. */
export async function GET() {
  return NextResponse.json({ theme: await getCurrentTheme() });
}
