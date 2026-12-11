import { NextResponse } from "next/server";
import { getDb } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";
export async function GET() {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getDb();
  return new NextResponse(JSON.stringify(db, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"` } });
}
