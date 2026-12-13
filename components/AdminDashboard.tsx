"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ThemePanel from "@/components/ThemePanel";

type AnyObj = Record<string, unknown>;
type DbData = AnyObj;

const TABS = ["Overview", "Profile", "Hero", "About", "Services", "Skills", "Experience", "Education", "Projects", "Certifications", "Testimonials", "Messages", "Social", "Navigation", "Settings", "Theme", "Media", "Logs", "Backup"] as const;
const COLLECTION_TABS: Record<string, string> = { Services: "services", Skills: "skills", Experience: "experiences", Education: "education", Projects: "projects", Certifications: "certifications", Testimonials: "testimonials", Social: "socialLinks", Navigation: "navItems", Media: "media" };
const SINGLETON_TABS: Record<string, string> = { Profile: "profile", Hero: "hero", About: "about", Settings: "settings" };

// v9: defaults for "+ Add new". ItemFields renders one input per key
// of the editing object, so starting from {} showed an EMPTY form
// with only Save/Cancel — nothing could be typed or added. Start
// from a full set of fields per collection instead (server assigns
// id + sortOrder and defaults visible/published on create).
const DEFAULT_NEW_ITEM: Record<string, AnyObj> = {
  services: { title: "", icon: "", description: "", visible: true },
  skills: { name: "", category: "", percentage: 50, visible: true },
  experiences: { company: "", jobTitle: "", startDate: "", endDate: "", isCurrent: false, description: "", visible: true },
  education: { institution: "", degree: "", subject: "", passingYear: "", description: "", visible: true },
  projects: { title: "", description: "", category: "", technologies: [], image: "", liveUrl: "", githubUrl: "", featured: false, published: true },
  certifications: { name: "", organization: "", issueDate: "", credentialId: "", image: "", verifyUrl: "", visible: true },
  testimonials: { name: "", designation: "", photo: "", review: "", rating: 5, visible: true },
  socialLinks: { platform: "", url: "", icon: "", visible: true },
  navItems: { label: "", href: "", visible: true },
  media: { name: "", url: "", type: "", size: 0 },
  whyHire: { title: "", icon: "", description: "" },
};

function fieldInput(key: string, value: unknown, onChange: (v: unknown) => void) {
  if (typeof value === "boolean") return <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5" />;
  if (typeof value === "number") return <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-white" />;
  if (Array.isArray(value)) return <input value={(value as unknown[]).join(", ")} onChange={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-white" placeholder="Comma separated" />;
  const long = /description|review|text|bio|objective|message/.test(key);
  if (long) return <textarea value={String(value ?? "")} rows={3} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-white" />;
  return <input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-white" />;
}

const IMAGE_FIELD = /(photo|image|avatar|logo|thumbnail|cover)/i;

/** Image field (v3): URL input + preview + direct Upload photo button.
 *  Uploads via /api/admin/upload (same as Media tab) and puts the
 *  returned URL into the form field, so users never have to hunt
 *  for the Media tab or copy URLs by hand. */
function ImageField({ fieldKey, value, onChange, onUploaded }: { fieldKey: string; value: string; onChange: (v: unknown) => void; onUploaded?: (url: string) => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true); setStatus("Uploading…");
    try {
      const fd = new FormData(); fd.append("file", f);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) { setStatus(data.error || "Upload failed. Try a JPG/PNG under 5 MB."); return; }
      onChange(data.url);
      if (onUploaded) { onUploaded(data.url); setStatus("Photo uploaded and saved ✓"); }
      else setStatus("Photo uploaded ✓ Now click Save below.");
    } catch { setStatus("Upload failed. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-start gap-3">
        {value ? <img src={value} alt={`${fieldKey} preview`} className="h-24 w-24 shrink-0 rounded-xl object-cover border border-white/15" /> : <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 text-xs text-gray-500">No photo</div>}
        <div className="min-w-0 flex-1 space-y-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Image URL (or upload →)" className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-white" />
          <label className={`inline-block px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm ${busy ? "opacity-60" : "cursor-pointer"}`}>
            {busy ? "Uploading…" : "📷 Upload photo"}
            <input type="file" className="hidden" accept="image/*" disabled={busy} onChange={upload} />
          </label>
          {value && <button type="button" onClick={() => { onChange(""); setStatus("Photo removed from form. Click Save to apply."); }} className="ml-2 px-3 py-2 rounded-xl bg-red-500/20 text-red-300 text-sm">Remove</button>}
        </div>
      </div>
      <p className="text-xs text-gray-500">Upload a photo or paste an image URL.{onUploaded ? " Uploaded photos save automatically." : " After upload, click Save."}</p>
      {status && <p className="text-xs text-accent">{status}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [db, setDb] = useState<DbData | null>(null);
  const [messages, setMessages] = useState<AnyObj[]>([]);
  const [tab, setTab] = useState<string>("Overview");
  const [editing, setEditing] = useState<AnyObj | null>(null);
  const [notice, setNotice] = useState("");
  const router = useRouter();

  const load = useCallback(async () => {
    // Content from /api/content (no messages/logs there since v6 —
    // privacy), inbox from the authenticated /api/admin/messages.
    const [contentRes, messagesRes] = await Promise.all([
      fetch("/api/content"),
      fetch("/api/admin/messages"),
    ]);
    if (contentRes.ok) setDb(await contentRes.json());
    if (messagesRes.ok) {
      const data = await messagesRes.json().catch(() => ({}));
      setMessages((data.messages as AnyObj[]) || []);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setNotice(data.error || "Failed"); return false; }
    setNotice("Saved ✓ — public site updates immediately.");
    await load(); return true;
  }

  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }

  if (!db) return <p className="p-8">Loading dashboard…</p>;
  const supabaseOn = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const unread = messages.filter((m) => !m.read).length;

  const collection = COLLECTION_TABS[tab];
  const singleton = SINGLETON_TABS[tab];
  const items = collection ? ((db[collection] as AnyObj[]) || []) : [];

  function move(id: string, dir: number) {
    const sorted = [...items].sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
    const i = sorted.findIndex((x) => x.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= sorted.length) return;
    [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
    post("/api/admin/items", { action: "reorder", collection, ids: sorted.map((x) => x.id) });
  }

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden">
      <aside className="w-56 shrink-0 border-r border-white/10 p-4 space-y-1 hidden md:block">
        <h1 className="font-bold text-white text-lg px-2 pb-3">Portfolio CMS</h1>
        {TABS.map((t) => (
          <button key={t} onClick={() => { setTab(t); setEditing(null); }} className={`block w-full text-left px-3 py-2 rounded-lg text-sm ${tab === t ? "bg-accent/20 text-accent font-bold" : "text-gray-300 hover:bg-white/5"}`}>
            {t}{t === "Messages" && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="block px-3 py-2 text-sm text-gray-400">View public site ↗</a>
        <button onClick={logout} className="block w-full text-left px-3 py-2 text-sm text-red-400">Log out</button>
      </aside>

      <div className="flex-1 min-w-0 max-w-full p-4 sm:p-8">
        <div className="md:hidden flex flex-wrap gap-2 mb-4">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-xs ${tab === t ? "bg-accent text-darkBg font-bold" : "glass"}`}>{t}</button>)}</div>
        <h2 className="text-2xl font-bold text-white mb-1">{tab}</h2>
        {notice && <p className="text-accent text-sm mb-4">{notice}</p>}

        {tab === "Overview" && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[["Services", (db.services as AnyObj[]).length], ["Skills", (db.skills as AnyObj[]).length], ["Projects", (db.projects as AnyObj[]).length], ["Testimonials", (db.testimonials as AnyObj[]).length], ["Messages", messages.length], ["Unread messages", unread], ["Media files", ((db.media as AnyObj[]) || []).length], ["Certifications", (db.certifications as AnyObj[]).length]].map(([label, n]) => (
              <div key={String(label)} className="glass rounded-2xl p-6"><p className="text-3xl font-extrabold text-white">{String(n)}</p><p className="text-sm text-gray-400">{label}</p></div>
            ))}
            <div className="glass rounded-2xl p-6 sm:col-span-2"><p className="font-bold text-white mb-2">Supabase status</p><p className="text-sm text-gray-400">{supabaseOn ? "Connected (env vars set)." : "Not connected — app is using the local JSON store. See README to connect Supabase."}</p></div>
          </div>
        )}

        {singleton && (
          <SingletonForm key={tab} data={db[singleton] as AnyObj} onSave={(data) => post("/api/admin/save", { section: singleton, data })} />
        )}

        {collection && (
          <div>
            <button onClick={() => setEditing(structuredClone(DEFAULT_NEW_ITEM[collection] || {}))} className="mb-4 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm">+ Add new</button>
            {editing !== null && (
              <div className="glass rounded-2xl p-5 mb-6 space-y-3">
                <h3 className="font-bold text-white">{editing.id ? "Edit item" : "New item"}</h3>
                <ItemFields item={editing} setItem={setEditing} />
                <div className="flex gap-2">
                  <button onClick={async () => { const ok = await post("/api/admin/items", editing.id ? { action: "update", collection, id: editing.id, item: editing } : { action: "create", collection, item: editing }); if (ok) setEditing(null); }} className="px-4 py-2 rounded-xl bg-accent text-darkBg font-bold text-sm">Save</button>
                  <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl glass text-sm">Cancel</button>
                </div>
                <p className="text-xs text-gray-500">Tip: for Projects, put technologies as a comma list. Toggle published/visible to hide an item from the public site without deleting it.</p>
              </div>
            )}
            <div className="space-y-3">
              {items.sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)).map((it) => (
                <div key={String(it.id)} className="glass rounded-2xl p-4 flex flex-wrap items-center gap-3 w-full max-w-full">
                  <div className="flex-1 min-w-0 basis-56"><p className="font-bold text-white truncate">{String(it.title || it.name || it.jobTitle || it.degree || it.label || it.platform || it.id)}</p><p className="text-xs text-gray-400 truncate">{String(it.company || it.institution || it.organization || it.description || it.review || it.url || it.email || "")}</p></div>
                  <span className="text-xs text-gray-400">{it.visible === false || it.published === false ? "Hidden" : "Visible"}</span>
                  <button onClick={() => move(String(it.id), -1)} className="px-2 py-1 rounded glass text-xs">↑</button>
                  <button onClick={() => move(String(it.id), 1)} className="px-2 py-1 rounded glass text-xs">↓</button>
                  <button onClick={() => setEditing({ ...it })} className="px-3 py-1 rounded glass text-xs">Edit</button>
                  <button onClick={() => post("/api/admin/items", { action: "duplicate", collection, id: it.id })} className="px-3 py-1 rounded glass text-xs">Duplicate</button>
                  <button onClick={() => { if (confirm("Delete this item?")) post("/api/admin/items", { action: "delete", collection, id: it.id }); }} className="px-3 py-1 rounded bg-red-500/20 text-red-300 text-xs">Delete</button>
                </div>
              ))}
              {items.length === 0 && <p className="text-gray-400">Nothing here yet — add your first item above. {tab === "Certifications" && "No certificates were invented; add only real ones."}</p>}
            </div>
          </div>
        )}

        {tab === "Messages" && (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={String(m.id)} className="glass rounded-2xl p-5">
                <p className="font-bold text-white">{String(m.name)} — {String(m.email)} {!m.read && <span className="text-accent text-xs">• UNREAD</span>}</p>
                <p className="text-sm text-gray-400">{String(m.subject || "")} {String(m.phone || "")}</p>
                <p className="text-sm text-gray-300 mt-2">{String(m.message)}</p>
                <p className="text-xs text-gray-500 mt-1">{String(m.createdAt || "")}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => post("/api/admin/save", { section: "message", id: m.id, read: !m.read })} className="px-3 py-1 rounded glass text-xs">{m.read ? "Mark unread" : "Mark read"}</button>
                  <button onClick={() => { if (confirm("Delete this message?")) post("/api/admin/save", { section: "message", id: m.id, delete: true }); }} className="px-3 py-1 rounded bg-red-500/20 text-red-300 text-xs">Delete</button>
                </div>
              </div>
            ))}
            {messages.length === 0 && <p className="text-gray-400">No contact messages yet. Messages from the public contact form will appear here.</p>}
          </div>
        )}

        {tab === "Theme" && <ThemePanel />}

        {tab === "Media" && <MediaPanel media={(db.media as AnyObj[]) || []} reload={load} notify={setNotice} onSetProfilePhoto={(url) => post("/api/admin/save", { section: "profile", data: { ...(db.profile as AnyObj), photo: url } })} />}

        {tab === "Logs" && (
          <div className="space-y-2">{((db.logs as AnyObj[]) || []).slice(0, 50).map((l) => <p key={String(l.id)} className="text-sm glass rounded-lg px-4 py-2"><span className="text-accent">{String(l.action)}</span> — {String(l.detail)} <span className="text-gray-500">{String(l.createdAt || "")}</span></p>)}
          {((db.logs as AnyObj[]) || []).length === 0 && <p className="text-gray-400">No activity logged yet.</p>}</div>
        )}

        {tab === "Backup" && (
          <div className="glass rounded-2xl p-6 space-y-4">
            <p className="text-gray-300">Download a full JSON backup of all portfolio content (services, projects, messages, settings, logs).</p>
            <a href="/api/admin/export" className="inline-block px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold">Download backup JSON</a>
            <p className="text-sm text-gray-400">Media files live in <code>public/uploads/</code> — back that folder up separately (or the Supabase <code>media</code> bucket once connected). To restore, replace <code>data/db.json</code> and restart.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SingletonForm({ data, onSave }: { data: AnyObj; onSave: (d: AnyObj) => void }) {
  const [form, setForm] = useState<AnyObj>(data);
  useEffect(() => setForm(data), [data]);
  return (
    <div className="glass rounded-2xl p-5 space-y-3 max-w-3xl">
      {/* Auto-save on image upload: saves the whole current form
          (including any other edits) so the photo is live at once. */}
      <ItemFields item={form} setItem={setForm} onImageUploaded={(key, url) => { const next = { ...form, [key]: url }; setForm(next); onSave(next); }} />
      <button onClick={() => onSave(form)} className="px-5 py-2.5 rounded-xl bg-accent text-darkBg font-bold text-sm">Save changes</button>
      <p className="text-xs text-gray-500">Saved changes appear on the public site immediately. Live preview: open the public site in another tab and refresh after saving.</p>
    </div>
  );
}

function ItemFields({ item, setItem, onImageUploaded }: { item: AnyObj; setItem: (v: AnyObj) => void; onImageUploaded?: (key: string, url: string) => void }) {
  return <>{Object.entries(item).filter(([k]) => k !== "id" && k !== "sortOrder" && k !== "stats").map(([k, v]) => (
    <div key={k}><span className="text-xs text-gray-400 uppercase">{k}</span>
      {IMAGE_FIELD.test(k) && (typeof v === "string" || v == null)
        ? <ImageField fieldKey={k} value={String(v ?? "")} onChange={(nv) => setItem({ ...item, [k]: nv })} onUploaded={onImageUploaded ? (url) => onImageUploaded(k, url) : undefined} />
        : <label className="block">{fieldInput(k, v, (nv) => setItem({ ...item, [k]: nv }))}</label>}
    </div>
  ))}</>;
}

function MediaPanel({ media, reload, notify, onSetProfilePhoto }: { media: AnyObj[]; reload: () => void; notify: (s: string) => void; onSetProfilePhoto: (url: string) => void }) {
  const [q, setQ] = useState("");
  async function copyUrl(url: string) {
    try { await navigator.clipboard.writeText(url); notify(`URL copied: ${url}`); }
    catch { notify(`Copy this URL: ${url}`); }
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const fd = new FormData(); fd.append("file", f);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    notify(res.ok ? `Uploaded: ${data.url}` : (data.error || "Upload failed"));
    if (res.ok) reload();
  }
  const list = media.filter((m) => String(m.name).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <label className="inline-block px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm cursor-pointer">Upload image / PDF (max 5 MB)<input type="file" className="hidden" accept="image/*,application/pdf" onChange={upload} /></label>
      <p className="text-sm text-gray-400 mt-3">Tip: profile photo change korte chaile <b>Profile tab → photo → 📷 Upload photo</b> use koro. Ekhane upload kore <b>Set as profile photo</b> button diyeo bosano jabe, ba <b>Copy URL</b> kore jekono image field-e paste kora jabe.</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search media…" className="block mt-4 w-full max-w-md px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-white" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
        {list.map((m) => (
          <div key={String(m.id)} className="glass rounded-2xl p-4">
            {String(m.type).startsWith("image") && <img src={String(m.url)} alt={String(m.name)} className="h-32 w-full object-cover rounded-xl mb-2" />}
            <p className="text-sm text-white break-all">{String(m.name)}</p>
            <p className="text-xs text-gray-400 break-all">{String(m.url)} • {Math.round(Number(m.size || 0) / 1024)} KB</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => copyUrl(String(m.url))} className="px-3 py-1 rounded glass text-xs">Copy URL</button>
              {String(m.type).startsWith("image") && <button onClick={() => onSetProfilePhoto(String(m.url))} className="px-3 py-1 rounded bg-accent text-darkBg font-bold text-xs">Set as profile photo</button>}
              <button onClick={async () => { if (!confirm("Delete this media file?")) return; await fetch("/api/admin/items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", collection: "media", id: m.id }) }); reload(); }} className="px-3 py-1 rounded bg-red-500/20 text-red-300 text-xs">Delete</button>
            </div>
          </div>
        ))}
      </div>
      {list.length === 0 && <p className="text-gray-400 mt-4">No media yet.</p>}
    </div>
  );
}
