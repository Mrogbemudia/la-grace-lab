import { NextResponse } from "next/server";
import { withInternalAuth } from "@/lib/internal-route";
import { registerFirstAdmin } from "@/lib/admins";

export const dynamic = "force-dynamic";

export const POST = withInternalAuth(async (req) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid" }, { status: 400 });
  }
  const result = await registerFirstAdmin(body);
  if (result.ok) return NextResponse.json(result);
  const status = result.reason === "invalid" ? 400 : result.reason === "not-configured" ? 503 : 403;
  return NextResponse.json(result, { status });
});
