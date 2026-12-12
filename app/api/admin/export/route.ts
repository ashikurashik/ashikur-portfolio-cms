import { NextResponse } from "next/server";
import { getCurrentDb } from "@/lib/contentServer";
import { isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // v9: backup includes Supabase-persisted content, not just local seed.
  const db = await getCurrentDb();
  return new NextResponse(JSON.stringify(db, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"` } });
}
