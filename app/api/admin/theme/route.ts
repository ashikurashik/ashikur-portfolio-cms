import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";
import { sanitizeTheme } from "@/lib/theme";
import { isSupabaseAdminConfigured, saveSiteTheme } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/** Save theme/design settings (v7). Authenticated only.
 *  Supabase first when configured — a failure is reported as 500 and
 *  nothing is claimed saved (run supabase/theme.sql). Local db.theme is
 *  always updated too, as the fallback when Supabase is not configured. */
export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const theme = sanitizeTheme((body as { theme?: unknown }).theme ?? body);

  if (isSupabaseAdminConfigured()) {
    try {
      await saveSiteTheme(theme);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Theme save failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // v9 note: local saveDb ONLY — theme lives in site_theme, never
  // write site_content from here (could clobber newer content).
  const db = getDb();
  db.theme = theme;
  logActivity(db, "theme", `Theme saved: ${theme.preset} (${theme.template}/${theme.mode})`);
  saveDb(db);
  // v8: drop any cached homepage/layout so the new theme shows at once.
  revalidatePath("/", "layout");
  revalidatePath("/");
  return NextResponse.json({ ok: true, theme });
}
