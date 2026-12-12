// Theme / design customization (v7).
//
// Client-safe: no server imports, no secrets. Used by the admin Theme
// panel, the public layout (CSS variables), and the theme API routes.

export type ThemeTemplate = "modern" | "classic" | "minimal";
export type ThemeMode = "dark" | "light";

export interface ThemeSettings {
  preset: string;
  template: ThemeTemplate;
  mode: ThemeMode;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  font: string;
  radius: number;
}

export const FONT_OPTIONS = [
  "Inter",
  "Poppins",
  "Roboto",
  "Montserrat",
  "Hind Siliguri",
  "Playfair Display",
] as const;

export const TEMPLATE_OPTIONS: { value: ThemeTemplate; label: string; hint: string }[] = [
  { value: "modern", label: "Modern Glass", hint: "Blurred glass cards (current look)" },
  { value: "classic", label: "Classic Solid", hint: "Solid cards with shadow, no blur" },
  { value: "minimal", label: "Minimal Flat", hint: "Flat, transparent cards, thin borders" },
];

/** Current site look (v1-v6) as the default theme. */
export const DEFAULT_THEME: ThemeSettings = {
  preset: "Midnight Blue",
  template: "modern",
  mode: "dark",
  primary: "#3A86FF",
  secondary: "#8338EC",
  accent: "#00E5FF",
  background: "#050816",
  surface: "#0B1026",
  text: "#E2E8F0",
  muted: "#94A3B8",
  font: "Inter",
  radius: 24,
};

export const THEME_PRESETS: ThemeSettings[] = [
  DEFAULT_THEME,
  {
    preset: "Emerald Night",
    template: "modern",
    mode: "dark",
    primary: "#10B981",
    secondary: "#059669",
    accent: "#6EE7B7",
    background: "#04120D",
    surface: "#0A1F17",
    text: "#E6F4EE",
    muted: "#9DB8AC",
    font: "Poppins",
    radius: 20,
  },
  {
    preset: "Royal Purple",
    template: "modern",
    mode: "dark",
    primary: "#8B5CF6",
    secondary: "#D946EF",
    accent: "#C4B5FD",
    background: "#120826",
    surface: "#1E1038",
    text: "#EFE9FF",
    muted: "#B4A6D6",
    font: "Montserrat",
    radius: 24,
  },
  {
    preset: "Sunset Warm",
    template: "classic",
    mode: "dark",
    primary: "#F97316",
    secondary: "#EF4444",
    accent: "#FBBF24",
    background: "#1A0E08",
    surface: "#2A1A10",
    text: "#FFF1E6",
    muted: "#C9A98F",
    font: "Poppins",
    radius: 16,
  },
  {
    preset: "Ocean Teal",
    template: "modern",
    mode: "dark",
    primary: "#0EA5E9",
    secondary: "#14B8A6",
    accent: "#2DD4BF",
    background: "#04141C",
    surface: "#0A2230",
    text: "#E2F2F8",
    muted: "#93B4C4",
    font: "Roboto",
    radius: 20,
  },
  {
    preset: "Rose Pink",
    template: "modern",
    mode: "dark",
    primary: "#EC4899",
    secondary: "#A855F7",
    accent: "#F9A8D4",
    background: "#1A0714",
    surface: "#2A1020",
    text: "#FDECF4",
    muted: "#C8A3B8",
    font: "Poppins",
    radius: 28,
  },
  {
    preset: "Golden Dark",
    template: "classic",
    mode: "dark",
    primary: "#D4AF37",
    secondary: "#B45309",
    accent: "#FDE68A",
    background: "#12100A",
    surface: "#1F1B12",
    text: "#F5EEDD",
    muted: "#B8AC8E",
    font: "Playfair Display",
    radius: 12,
  },
  {
    preset: "Clean Light",
    template: "minimal",
    mode: "light",
    primary: "#2563EB",
    secondary: "#7C3AED",
    accent: "#0891B2",
    background: "#F8FAFC",
    surface: "#FFFFFF",
    text: "#0F172A",
    muted: "#475569",
    font: "Inter",
    radius: 16,
  },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function cleanColor(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_RE.test(value.trim())
    ? value.trim().toUpperCase()
    : fallback;
}

/** Validate untrusted theme input field by field; never throws. */
export function sanitizeTheme(input: unknown): ThemeSettings {
  const t = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const d = DEFAULT_THEME;
  const radiusRaw = typeof t.radius === "number" ? t.radius : Number(t.radius);
  return {
    preset:
      typeof t.preset === "string" && t.preset.trim()
        ? t.preset.trim().slice(0, 60)
        : d.preset,
    template: (["modern", "classic", "minimal"] as const).includes(t.template as ThemeTemplate)
      ? (t.template as ThemeTemplate)
      : d.template,
    mode: t.mode === "light" || t.mode === "dark" ? t.mode : d.mode,
    primary: cleanColor(t.primary, d.primary),
    secondary: cleanColor(t.secondary, d.secondary),
    accent: cleanColor(t.accent, d.accent),
    background: cleanColor(t.background, d.background),
    surface: cleanColor(t.surface, d.surface),
    text: cleanColor(t.text, d.text),
    muted: cleanColor(t.muted, d.muted),
    font: (FONT_OPTIONS as readonly string[]).includes(String(t.font))
      ? String(t.font)
      : d.font,
    radius: Number.isFinite(radiusRaw)
      ? Math.min(32, Math.max(0, Math.round(radiusRaw)))
      : d.radius,
  };
}

/** "#3A86FF" -> "58 134 255" (for Tailwind rgb(var(--x-rgb) / <alpha>)). */
export function hexToRgbTriplet(hex: string): string {
  const clean = HEX_RE.test(hex) ? hex : DEFAULT_THEME.primary;
  const n = parseInt(clean.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function fontStack(font: string): string {
  const serif = font === "Playfair Display";
  return `'${font}', ${serif ? "Georgia, serif" : "system-ui, sans-serif"}`;
}

/** CSS variables for the <body> style prop. */
export function themeStyleVars(theme: ThemeSettings): Record<string, string> {
  const t = sanitizeTheme(theme);
  return {
    "--primary": t.primary,
    "--secondary": t.secondary,
    "--accent": t.accent,
    "--bg": t.background,
    "--surface": t.surface,
    "--text": t.text,
    "--muted": t.muted,
    "--radius": `${t.radius}px`,
    "--font": fontStack(t.font),
    "--primary-rgb": hexToRgbTriplet(t.primary),
    "--secondary-rgb": hexToRgbTriplet(t.secondary),
    "--accent-rgb": hexToRgbTriplet(t.accent),
  };
}
