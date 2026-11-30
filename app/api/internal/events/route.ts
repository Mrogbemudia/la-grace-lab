import { NextResponse } from "next/server";
import { withInternalAuth } from "@/lib/internal-route";
import { eventSchema, logSystemEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export const POST = withInternalAuth(async (req) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }
  if (!eventSchema.safeParse(body).success) return NextResponse.json({ ok: false, error: "invalid event" }, { status: 400 });
  const event = await logSystemEvent(body);
  return NextResponse.json({ ok: true, id: event.id }, { status: 201 });
});
