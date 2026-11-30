import { NextResponse } from "next/server";
import { withInternalAuth } from "@/lib/internal-route";
import { isApprovedAdmin } from "@/lib/admins";

export const dynamic = "force-dynamic";

// GET /api/internal/admins/check?telegramId=123  ->  { approved: true | false }
export const GET = withInternalAuth(async (req) => {
  const telegramId = new URL(req.url).searchParams.get("telegramId");
  if (!telegramId) return NextResponse.json({ error: "telegramId is required" }, { status: 400 });
  return NextResponse.json({ approved: await isApprovedAdmin(telegramId) });
});
