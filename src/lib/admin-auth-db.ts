import { hashPassword, verifyAdminCredentials, verifyPasswordHash, verifyTotp } from "./totp";

interface AdminUserRow {
  id: string;
  username: string;
  password_hash: string;
  totp_secret?: string | null;
}

function getSupabaseAdminConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (url && key) return { url: url.replace(/\/+$/, ""), key };
  return null;
}

export async function getAdminUserFromDb(): Promise<AdminUserRow | null> {
  const sb = getSupabaseAdminConfig();
  if (!sb) return null;
  try {
    const res = await fetch(`${sb.url}/rest/v1/admin_users?id=eq.super_admin&select=id,username,password_hash,totp_secret`, {
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as AdminUserRow[];
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  } catch {
    return null;
  }
}

export async function saveAdminUserToDb(params: {
  username: string;
  password: string;
  totpSecret?: string;
}): Promise<void> {
  const sb = getSupabaseAdminConfig();
  if (!sb) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  const password_hash = hashPassword(params.password);
  const res = await fetch(`${sb.url}/rest/v1/admin_users?on_conflict=id`, {
    method: "POST",
    headers: {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      id: "super_admin",
      username: params.username.trim(),
      password_hash,
      totp_secret: params.totpSecret || process.env.ADMIN_TOTP_SECRET || null,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Supabase admin_users save failed (${res.status}): ${errText}`);
  }
}

export async function isDbOrEnvAuthConfigured(): Promise<boolean> {
  const hasTotp = Boolean(process.env.ADMIN_TOTP_SECRET);
  if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD && hasTotp) return true;
  const dbUser = await getAdminUserFromDb();
  return Boolean(dbUser && (dbUser.totp_secret || hasTotp));
}

export async function verifyAdminLogin(params: {
  username: string;
  password: string;
  code: string;
}): Promise<boolean> {
  const dbUser = await getAdminUserFromDb();
  if (dbUser) {
    const userMatch = dbUser.username.trim() === params.username.trim();
    const passMatch = verifyPasswordHash(params.password, dbUser.password_hash);
    const totpSecret = dbUser.totp_secret || process.env.ADMIN_TOTP_SECRET || "";
    const totpMatch = verifyTotp(params.code, totpSecret, 1);
    return userMatch && passMatch && totpMatch;
  }

  // Fallback to env vars (and auto-seed hashed password into Supabase DB on first successful login!)
  const envCredsOk = verifyAdminCredentials(params.username, params.password);
  const envTotpOk = verifyTotp(params.code, process.env.ADMIN_TOTP_SECRET || "", 1);
  if (envCredsOk && envTotpOk) {
    try {
      await saveAdminUserToDb({
        username: params.username.trim(),
        password: params.password,
      });
    } catch {
      // Non-fatal if admin_users table hasn't been created yet
    }
    return true;
  }
  return false;
}
