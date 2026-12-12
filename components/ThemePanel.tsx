"use client";
import { useEffect, useState } from "react";
import {
  DEFAULT_THEME,
  FONT_OPTIONS,
  TEMPLATE_OPTIONS,
  THEME_PRESETS,
  sanitizeTheme,
  type ThemeSettings,
} from "@/lib/theme";

const COLOR_FIELDS: { key: keyof ThemeSettings; label: string }[] = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "accent", label: "Accent" },
  { key: "background", label: "Background" },
  { key: "surface", label: "Card / Surface" },
  { key: "text", label: "Text" },
  { key: "muted", label: "Muted text" },
];

export default function ThemePanel() {
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/theme")
      .then((r) => r.json())
      .then((d) => setTheme(sanitizeTheme(d.theme)))
      .catch(() => setTheme(DEFAULT_THEME))
      .finally(() => setLoaded(true));
  }, []);

  function update(patch: Partial<ThemeSettings>) {
    setTheme((t) => ({ ...t, ...patch, preset: patch.preset ?? "Custom" }));
    setNotice("");
    setError("");
  }

  async function save() {
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: sanitizeTheme(theme) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Theme save failed. Please try again.");
      } else {
        setTheme(sanitizeTheme(data.theme));
        setNotice("Theme saved ✓ — public site updated. Refresh the public site tab to see it.");
      }
    } catch {
      setError("Theme save failed. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return <p className="text-gray-400">Loading theme…</p>;

  const previewCardBg =
    theme.template === "minimal"
      ? "transparent"
      : theme.template === "classic"
        ? theme.surface
        : `color-mix(in srgb, ${theme.surface} 72%, transparent)`;

  return (
    <div className="space-y-8 max-w-5xl">
      <p className="text-gray-400 text-sm">
        Pick a ready-made theme, or make your own with template style, colors and font.
        Press <strong className="text-white">Save theme</strong> — the public site updates right away.
      </p>

      {/* Presets */}
      <section>
        <h3 className="font-bold text-white mb-3">Theme presets</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {THEME_PRESETS.map((p) => {
            const selected = theme.preset === p.preset;
            return (
              <button
                key={p.preset}
                onClick={() => update({ ...p })}
                className={`text-left rounded-2xl p-3 border ${selected ? "border-accent ring-2 ring-accent/60" : "border-white/10"}`}
                style={{ background: p.background }}
              >
                <span className="flex gap-1.5 mb-2">
                  {[p.primary, p.secondary, p.accent, p.surface].map((c, i) => (
                    <span key={i} className="w-6 h-6 rounded-full border border-white/20" style={{ background: c }} />
                  ))}
                </span>
                <span className="block text-sm font-bold" style={{ color: p.text }}>{p.preset}</span>
                <span className="block text-xs" style={{ color: p.muted }}>
                  {p.template} · {p.mode} · {p.font}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Template + mode */}
      <section className="grid sm:grid-cols-2 gap-6">
        <div>
          <h3 className="font-bold text-white mb-3">Template / design style</h3>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_OPTIONS.map((o) => (
              <button
                key={o.value}
                title={o.hint}
                onClick={() => update({ template: o.value })}
                className={`px-4 py-2 rounded-full text-sm ${theme.template === o.value ? "bg-accent text-darkBg font-bold" : "glass text-gray-300"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {TEMPLATE_OPTIONS.find((o) => o.value === theme.template)?.hint}
          </p>
        </div>
        <div>
          <h3 className="font-bold text-white mb-3">Mode</h3>
          <div className="flex gap-2">
            {(["dark", "light"] as const).map((m) => (
              <button
                key={m}
                onClick={() => update({ mode: m })}
                className={`px-4 py-2 rounded-full text-sm capitalize ${theme.mode === m ? "bg-accent text-darkBg font-bold" : "glass text-gray-300"}`}
              >
                {m === "dark" ? "🌙 Dark" : "☀️ Light"}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">Tip: for Light mode, also pick light Background / dark Text colors (try the Clean Light preset).</p>
        </div>
      </section>

      {/* Colors */}
      <section>
        <h3 className="font-bold text-white mb-3">Custom colors</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {COLOR_FIELDS.map(({ key, label }) => (
            <label key={key} className="glass rounded-2xl px-4 py-3 flex items-center gap-3">
              <input
                type="color"
                value={String(theme[key])}
                onChange={(e) => update({ [key]: e.target.value.toUpperCase() } as Partial<ThemeSettings>)}
                className="w-10 h-10 rounded cursor-pointer bg-transparent border-0 shrink-0"
              />
              <span className="flex-1">
                <span className="block text-sm font-semibold text-white">{label}</span>
                <input
                  value={String(theme[key])}
                  onChange={(e) => update({ [key]: e.target.value } as Partial<ThemeSettings>)}
                  className="w-28 px-2 py-1 rounded bg-white/5 border border-white/15 text-white text-xs uppercase"
                  maxLength={7}
                  spellCheck={false}
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      {/* Font + radius */}
      <section className="grid sm:grid-cols-2 gap-6">
        <label className="block">
          <span className="font-bold text-white block mb-3">Font</span>
          <select
            value={theme.font}
            onChange={(e) => update({ font: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-bold text-white block mb-3">Card corner radius: {theme.radius}px</span>
          <input
            type="range"
            min={0}
            max={32}
            value={theme.radius}
            onChange={(e) => update({ radius: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
          <span className="text-xs text-gray-500">0 = sharp corners, 32 = very round</span>
        </label>
      </section>

      {/* Live preview */}
      <section>
        <h3 className="font-bold text-white mb-3">Live preview</h3>
        <div
          className="rounded-3xl p-6 sm:p-8 border border-white/10"
          style={{ background: theme.background, color: theme.text, fontFamily: `'${theme.font}', system-ui, sans-serif` }}
        >
          <span
            className="inline-block px-3 py-1 text-xs font-mono uppercase"
            style={{
              color: theme.accent,
              background: previewCardBg,
              border: `1px solid ${theme.accent}55`,
              borderRadius: 999,
            }}
          >
            ● Assistant IT Officer — Uttara University
          </span>
          <h4 className="text-3xl font-extrabold mt-4" style={{ color: theme.text }}>
            Hello, I&apos;m{" "}
            <span
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.accent}, ${theme.secondary})`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Md. Ashikur Rahman
            </span>
          </h4>
          <p className="mt-2 text-sm" style={{ color: theme.muted }}>
            IT Support, User Support &amp; Networking — Solved Fast, Right at Your Desk.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <span
              className="px-5 py-2.5 font-bold text-sm text-white"
              style={{
                background: `linear-gradient(90deg, ${theme.primary}, ${theme.accent})`,
                borderRadius: Math.min(theme.radius, 16),
              }}
            >
              Download Resume
            </span>
            <span
              className="px-5 py-2.5 font-semibold text-sm"
              style={{
                background: previewCardBg,
                color: theme.text,
                border: `1px solid ${theme.muted}66`,
                borderRadius: Math.min(theme.radius, 16),
              }}
            >
              Hire Me
            </span>
          </div>
          <div
            className="mt-6 p-5"
            style={{
              background: previewCardBg,
              border: `1px solid ${theme.muted}44`,
              borderRadius: theme.radius,
              boxShadow: theme.template === "classic" ? "0 10px 30px rgba(0,0,0,0.35)" : "none",
            }}
          >
            <p className="font-bold" style={{ color: theme.text }}>Networking Troubleshooting</p>
            <p className="text-sm mt-1" style={{ color: theme.muted }}>
              Fast diagnosis and fixing of LAN/WAN, Wi-Fi, DNS/DHCP and connectivity problems.
            </p>
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save theme"}
        </button>
        <button
          onClick={() => update({ ...DEFAULT_THEME })}
          className="px-5 py-3 rounded-xl glass text-sm text-gray-200"
        >
          Reset to Midnight Blue
        </button>
        <a href="/" target="_blank" rel="noreferrer" className="text-accent text-sm">
          View public site ↗
        </a>
      </div>
      {notice && <p className="text-accent text-sm">{notice}</p>}
      {error && <p className="text-red-400 text-sm">{error}</p>}
    </div>
  );
}
