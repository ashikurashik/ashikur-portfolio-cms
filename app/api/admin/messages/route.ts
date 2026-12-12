import { NextResponse } from "next/server";
import { getDb } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";
import { isSupabaseAdminConfigured, listContactMessages } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/** Authenticated admin inbox (v6).
 *  Supabase when configured, otherwise the local db.messages.
 *  Always mapped to the dashboard shape. */
export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isSupabaseAdminConfigured()) {
    try {
      const rows = await listContactMessages();
      return NextResponse.json({
        messages: rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone || "",
          subject: r.subject || "",
          message: r.message,
          read: Boolean(r.is_read),
          createdAt: r.created_at,
        })),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load messages";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ messages: getDb().messages });
}
