import { NextResponse } from "next/server";
import { withInternalAuth } from "@/lib/internal-route";
import { helpText } from "@/lib/admin-commands";

export const dynamic = "force-dynamic";

export const GET = withInternalAuth(async () => NextResponse.json({ text: helpText() }));
