// Server-only current-theme resolver (v7).
// Supabase site_theme wins (survives Vercel serverless), then the local
// db.json theme, then DEFAULT_THEME via sanitizeTheme.
import { getSiteTheme } from "./supabaseAdmin";
import { getDb } from "./store";
import { sanitizeTheme, type ThemeSettings } from "./theme";

export async function getCurrentTheme(): Promise<ThemeSettings> {
  const fromSupabase = await getSiteTheme();
  if (fromSupabase) return fromSupabase;
  try {
    return sanitizeTheme(getDb().theme);
  } catch {
    return sanitizeTheme(null);
  }
}
