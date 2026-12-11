import { NextResponse } from "next/server";
import fs from "fs"; import path from "path";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Only JPG, PNG, WebP, GIF or PDF allowed." }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "File must be under 5 MB." }, { status: 400 });
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const name = `${Date.now()}-${safe}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(dir, name), buf);
  const db = getDb();
  const item = { id: `media-${Date.now()}`, name, url: `/uploads/${name}`, type: file.type, size: file.size, createdAt: new Date().toISOString() };
  db.media.unshift(item); logActivity(db, "upload", `Uploaded ${name}`); saveDb(db);
  return NextResponse.json({ ok: true, url: item.url, item });
}
