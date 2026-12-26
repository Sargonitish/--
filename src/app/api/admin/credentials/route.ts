import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "../../../../lib/totp";
import { getAdminUserFromDb, saveAdminUserToDb } from "../../../../lib/admin-auth-db";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dbUser = await getAdminUserFromDb();
  return NextResponse.json({
    savedInDb: Boolean(dbUser),
    username: dbUser?.username || process.env.ADMIN_USERNAME || "",
  });
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (username.length < 3) {
      return NextResponse.json({ error: "Username must be at least 3 characters." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    await saveAdminUserToDb({ username, password });
    return NextResponse.json({ success: true, username });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save credentials to Supabase DB" },
      { status: 500 }
    );
  }
}
