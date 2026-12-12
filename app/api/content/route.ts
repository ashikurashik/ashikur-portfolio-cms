import { NextResponse } from "next/server";
import { publicDb } from "@/lib/store";
import { getCurrentDb } from "@/lib/contentServer";

// v9: content lives in Supabase site_content; never serve a cached
// copy or admin additions would not show up in the dashboard/site.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  return NextResponse.json(publicDb(await getCurrentDb()));
}
