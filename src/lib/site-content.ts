import fs from "fs/promises";
import path from "path";
import { DEFAULT_SITE_CONTENT, type SiteContent } from "./site-defaults";

const ROW_ID = "main";
const LOCAL_FILE = path.join(process.cwd(), "data", "site-content.json");

function getSupabaseConfig(): { url: string; readKey: string; writeKey: string | null } | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const writeKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    null;
  const readKey =
    writeKey ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (url && readKey) return { url: url.replace(/\/+$/, ""), readKey, writeKey };
  return null;
}

export function mergeSiteContent(partial: Partial<SiteContent> | null | undefined): SiteContent {
  if (!partial || typeof partial !== "object") return DEFAULT_SITE_CONTENT;
  return {
    me: {
      ...DEFAULT_SITE_CONTENT.me,
      ...(partial.me || {}),
      socials: Array.isArray(partial.me?.socials) ? partial.me.socials : DEFAULT_SITE_CONTENT.me.socials,
    },
    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...(partial.hero || {}),
      pills:
        Array.isArray(partial.hero?.pills) && partial.hero.pills.length === 4
          ? (partial.hero.pills as [string, string, string, string])
          : DEFAULT_SITE_CONTENT.hero.pills,
      terminalFocusItems:
        Array.isArray(partial.hero?.terminalFocusItems) && partial.hero.terminalFocusItems.length === 3
          ? (partial.hero.terminalFocusItems as [string, string, string])
          : DEFAULT_SITE_CONTENT.hero.terminalFocusItems,
    },
    ribbonText: typeof partial.ribbonText === "string" ? partial.ribbonText : DEFAULT_SITE_CONTENT.ribbonText,
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...(partial.about || {}),
      pills:
        Array.isArray(partial.about?.pills) && partial.about.pills.length === 3
          ? (partial.about.pills as [string, string, string])
          : DEFAULT_SITE_CONTENT.about.pills,
    },
    stats: Array.isArray(partial.stats) ? partial.stats : DEFAULT_SITE_CONTENT.stats,
    services: Array.isArray(partial.services) ? partial.services : DEFAULT_SITE_CONTENT.services,
    projects: Array.isArray(partial.projects) ? partial.projects : DEFAULT_SITE_CONTENT.projects,
    process: Array.isArray(partial.process) ? partial.process : DEFAULT_SITE_CONTENT.process,
    experience: Array.isArray(partial.experience) ? partial.experience : DEFAULT_SITE_CONTENT.experience,
    education: Array.isArray(partial.education) ? partial.education : DEFAULT_SITE_CONTENT.education,
    certs: Array.isArray(partial.certs) ? partial.certs : DEFAULT_SITE_CONTENT.certs,
    skills: Array.isArray(partial.skills) ? partial.skills : DEFAULT_SITE_CONTENT.skills,
    skillBars: Array.isArray(partial.skillBars) ? partial.skillBars : DEFAULT_SITE_CONTENT.skillBars,
    faq: Array.isArray(partial.faq) ? partial.faq : DEFAULT_SITE_CONTENT.faq,
    cloak: {
      ...DEFAULT_SITE_CONTENT.cloak,
      ...(partial.cloak || {}),
    },
    footer: {
      ...DEFAULT_SITE_CONTENT.footer,
      ...(partial.footer || {}),
    },
  };
}

export async function getSiteContent(): Promise<{ content: SiteContent; storage: "supabase" | "file" | "default" }> {
  const sb = getSupabaseConfig();
  if (sb) {
    try {
      const res = await fetch(`${sb.url}/rest/v1/site_content?id=eq.${ROW_ID}&select=data`, {
        headers: {
          apikey: sb.readKey,
          Authorization: `Bearer ${sb.readKey}`,
        },
        cache: "no-store",
      });
      if (res.ok) {
        const rows = (await res.json()) as { data?: Partial<SiteContent> }[];
        if (Array.isArray(rows) && rows[0]?.data) {
          return { content: mergeSiteContent(rows[0].data), storage: "supabase" };
        }
      }
    } catch (err) {
      console.error("Supabase read error:", err);
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    return { content: mergeSiteContent(parsed), storage: "file" };
  } catch {
    return { content: DEFAULT_SITE_CONTENT, storage: "default" };
  }
}

export async function saveSiteContent(next: SiteContent): Promise<{ storage: "supabase" | "file" }> {
  const merged = mergeSiteContent(next);
  const sb = getSupabaseConfig();

  if (sb) {
    if (!sb.writeKey) {
      throw new Error(
        "Missing SUPABASE_SERVICE_ROLE_KEY (Secret key). The publishable key is read-only; add SUPABASE_SERVICE_ROLE_KEY in Vercel / .env.local."
      );
    }
    const res = await fetch(`${sb.url}/rest/v1/site_content?on_conflict=id`, {
      method: "POST",
      headers: {
        apikey: sb.writeKey,
        Authorization: `Bearer ${sb.writeKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: ROW_ID,
        data: merged,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Supabase save failed (${res.status}): ${errText}`);
    }
    try {
      await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
      await fs.writeFile(LOCAL_FILE, JSON.stringify(merged, null, 2), "utf8");
    } catch {
      // Expected on read-only Vercel filesystem
    }
    return { storage: "supabase" };
  }

  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(merged, null, 2), "utf8");
  return { storage: "file" };
}
