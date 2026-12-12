import { NextResponse } from "next/server";
import {
  getSupabaseAdminDiagnostics,
  isSupabaseAdminConfigured,
  adminExists,
} from "@/lib/supabaseAdmin";

// Diagnostic only (v5): shows WHY the Supabase admin check fails.
// Returns no secret and no part of any key — only host, key length,
// and whether the key looks like a JWT.
// v6: force-dynamic, otherwise Next prerenders/caches this route and
// setupDone goes stale.
export const dynamic = "force-dynamic";
export async function GET() {
  const diag = getSupabaseAdminDiagnostics();
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ...diag, adminCheck: "not-configured" });
  }
  try {
    const exists = await adminExists();
    return NextResponse.json({ ...diag, adminCheck: "ok", setupDone: exists });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ...diag, adminCheck: "failed", error: message }, { status: 500 });
  }
}
