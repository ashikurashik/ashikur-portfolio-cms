import fs from "fs";
import path from "path";
import { seedDb } from "./seed";
import { sanitizeTheme, type ThemeSettings } from "./theme";

export type { ThemeSettings };

export interface BaseItem { id: string; sortOrder: number; visible?: boolean }
export interface Service extends BaseItem { title: string; icon: string; description: string }
export interface Skill extends BaseItem { name: string; category: string; percentage: number }
export interface Experience extends BaseItem { company: string; jobTitle: string; startDate: string; endDate: string; isCurrent: boolean; description: string }
export interface Education extends BaseItem { institution: string; degree: string; subject: string; passingYear: string; description: string }
export interface Project { id: string; title: string; description: string; category: string; technologies: string[]; image: string; liveUrl: string; githubUrl: string; featured: boolean; published: boolean; sortOrder: number }
export interface Certification extends BaseItem { name: string; organization: string; issueDate: string; credentialId: string; image: string; verifyUrl: string }
export interface Testimonial extends BaseItem { name: string; designation: string; photo: string; review: string; rating: number }
export interface ContactMessage { id: string; name: string; email: string; phone: string; subject: string; message: string; read: boolean; createdAt: string }
export interface SocialLink extends BaseItem { platform: string; url: string; icon: string }
export interface NavItem extends BaseItem { label: string; href: string }
export interface MediaItem { id: string; name: string; url: string; type: string; size: number; createdAt: string }
export interface LogItem { id: string; action: string; detail: string; createdAt: string }

export interface Db {
  profile: { name: string; title: string; email: string; phone: string; location: string; photo: string; resumeUrl: string; bio: string; objective: string; available: boolean };
  hero: { badge: string; typedLines: string[]; tagline: string };
  about: { heading: string; text: string; focusAreas: string[]; stats: { id: string; label: string; value: number; suffix: string }[] };
  services: Service[]; skills: Skill[]; experiences: Experience[]; education: Education[];
  projects: Project[]; certifications: Certification[]; testimonials: Testimonial[];
  whyHire: { id: string; title: string; icon: string; description: string; sortOrder: number }[];
  messages: ContactMessage[]; socialLinks: SocialLink[]; navItems: NavItem[];
  settings: { siteName: string; seoTitle: string; seoDescription: string; ogImage: string; primaryColor: string; secondaryColor: string; accentColor: string; footerText: string; mapEmbed: string };
  media: MediaItem[]; logs: LogItem[];
  theme: ThemeSettings;
  admin: { email: string; passwordHash: string; createdAt: string } | null;
  sessions: { token: string; expiresAt: number }[];
}

const dbPath = path.join(process.cwd(), "data", "db.json");

// Vercel / serverless note: the filesystem is read-only at runtime and
// data/db.json is not guaranteed to persist between lambda instances.
// Keep an in-memory copy so setup/login work within a warm instance,
// and never let a failed disk write crash an API route (500).
let memoryDb: Db | null = null;

export function getDb(): Db {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(dbPath)) {
      const raw = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
      memoryDb = { ...structuredClone(seedDb), ...raw } as Db;
      // v7: old db.json files have no theme — seed merge fills it,
      // and sanitize guards against a hand-edited/invalid value.
      memoryDb.theme = sanitizeTheme(memoryDb.theme);
      return memoryDb;
    }
  } catch { /* fall through to seed */ }
  memoryDb = structuredClone(seedDb);
  try { saveDb(memoryDb); } catch { /* read-only filesystem: keep in-memory only */ }
  return memoryDb;
}

export function saveDb(db: Db) {
  memoryDb = db;
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  } catch {
    // On Vercel the disk is read-only: keep the in-memory copy and do not throw.
  }
}

export function logActivity(db: Db, action: string, detail: string) {
  db.logs.unshift({ id: `log-${Date.now()}`, action, detail, createdAt: new Date().toISOString() });
  db.logs = db.logs.slice(0, 200);
}

export function publicDb(db: Db) {
  // Privacy (v6): never expose contact messages or activity logs publicly
  // via /api/content, in addition to admin credentials/sessions.
  const { admin, sessions, messages, logs, ...rest } = db as Db & {
    admin?: unknown;
    sessions?: unknown;
    messages?: unknown;
    logs?: unknown;
  };
  void admin; void sessions; void messages; void logs;
  return rest;
}

export const COLLECTIONS = ["services", "skills", "experiences", "education", "projects", "certifications", "testimonials", "socialLinks", "navItems", "media", "whyHire"] as const;
export type CollectionName = (typeof COLLECTIONS)[number];
