import fs from "fs/promises";
import path from "path";
import { DEFAULT_SITE_CONTENT, type SiteContent } from "./site-defaults";

const REDIS_KEY = "nitish_portfolio_site_content_v1";
const LOCAL_FILE = path.join(process.cwd(), "data", "site-content.json");

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) return { url: url.replace(/\/+$/, ""), token };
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

export async function getSiteContent(): Promise<{ content: SiteContent; storage: "redis" | "file" | "default" }> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const res = await fetch(`${redis.url}/get/${REDIS_KEY}`, {
        headers: { Authorization: `Bearer ${redis.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (json.result) {
          const parsed = JSON.parse(json.result) as Partial<SiteContent>;
          return { content: mergeSiteContent(parsed), storage: "redis" };
        }
      }
    } catch (err) {
      console.error("Upstash Redis read error:", err);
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

export async function saveSiteContent(next: SiteContent): Promise<{ storage: "redis" | "file" }> {
  const merged = mergeSiteContent(next);
  const serialized = JSON.stringify(merged, null, 2);
  const redis = getRedisConfig();

  if (redis) {
    const res = await fetch(`${redis.url}/set/${REDIS_KEY}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redis.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(serialized),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Upstash Redis save failed (${res.status}): ${errText}`);
    }
    // Also try keeping local JSON in sync during local dev
    try {
      await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
      await fs.writeFile(LOCAL_FILE, serialized, "utf8");
    } catch {
      // Expected on read-only Vercel filesystem
    }
    return { storage: "redis" };
  }

  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, serialized, "utf8");
  return { storage: "file" };
}
