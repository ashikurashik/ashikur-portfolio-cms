import { NextResponse } from "next/server";
import fs from "fs"; import path from "path";
import { logActivity } from "@/lib/store";
import { getCurrentDb, saveCurrentDb } from "@/lib/contentServer";
import { isAuthenticated } from "@/lib/auth";
import { isSupabaseAdminConfigured, uploadMediaFile } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
const MAX = 5 * 1024 * 1024;

/** Upload media (v9): Supabase Storage bucket "media" when configured
 *  (public/uploads is read-only/per-instance on Vercel), local
 *  public/uploads otherwise. Metadata persists with site content. */
export async function POST(req: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Only JPG, PNG, WebP, GIF or PDF allowed." }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "File must be under 5 MB." }, { status: 400 });
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const name = `${Date.now()}-${safe}`;
  const buf = Buffer.from(await file.arrayBuffer());

  let url: string;
  try {
    if (isSupabaseAdminConfigured()) {
      url = await uploadMediaFile(name, buf, file.type);
    } else {
      const dir = path.join(process.cwd(), "public", "uploads");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, name), buf);
      url = `/uploads/${name}`;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const db = await getCurrentDb();
  const item = { id: `media-${Date.now()}`, name, url, type: file.type, size: file.size, createdAt: new Date().toISOString() };
  db.media.unshift(item); logActivity(db, "upload", `Uploaded ${name}`);
  try {
    await saveCurrentDb(db);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Content save failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, url: item.url, item });
}
