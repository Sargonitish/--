import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkRateLimit,
  clearAttempts,
  createSessionToken,
  isAdminAuthenticated,
  recordFailedAttempt,
  verifyAdminCredentials,
  verifyTotp,
} from "../../../../lib/totp";

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function isAuthConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_TOTP_SECRET &&
      process.env.ADMIN_USERNAME &&
      process.env.ADMIN_PASSWORD
  );
}

export async function GET() {
  const configured = isAuthConfigured();
  const authenticated = configured ? await isAdminAuthenticated() : false;
  return NextResponse.json({ configured, authenticated });
}

export async function POST(req: Request) {
  const secret = process.env.ADMIN_TOTP_SECRET;
  if (!isAuthConfigured() || !secret) {
    return NextResponse.json(
      { error: "ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_TOTP_SECRET must be configured on this server." },
      { status: 500 }
    );
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: { username?: string; password?: string; code?: string } = {};
  try {
    body = (await req.json()) as { username?: string; password?: string; code?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  const code = typeof body.code === "string" ? body.code : "";

  const credsValid = verifyAdminCredentials(username, password);
  const totpValid = verifyTotp(code, secret, 1);

  if (!credsValid || !totpValid) {
    recordFailedAttempt(ip);
    return NextResponse.json(
      { error: "Invalid username, password, or 6-digit Google Authenticator code." },
      { status: 401 }
    );
  }

  clearAttempts(ip);
  const token = createSessionToken();
  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
