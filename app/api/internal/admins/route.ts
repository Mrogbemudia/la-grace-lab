import { NextResponse } from "next/server";
import { withInternalAuth } from "@/lib/internal-route";
import { listAdmins } from "@/lib/admins";

export const dynamic = "force-dynamic";

// n8n error workflow uses this to know who to alert
export const GET = withInternalAuth(async () => NextResponse.json({ admins: await listAdmins() }));
