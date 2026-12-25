import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "../../../../lib/totp";
import { getSiteContent, saveSiteContent } from "../../../../lib/site-content";
import type { SiteContent } from "../../../../lib/site-defaults";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getSiteContent();
  return NextResponse.json(data);
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { content?: SiteContent };
    if (!body || !body.content || typeof body.content !== "object") {
      return NextResponse.json({ error: "Missing content payload" }, { status: 400 });
    }
    const result = await saveSiteContent(body.content);
    const updated = await getSiteContent();
    return NextResponse.json({ success: true, storage: result.storage, content: updated.content });
  } catch (err) {
    console.error("Admin content save error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save site content" },
      { status: 500 }
    );
  }
}
