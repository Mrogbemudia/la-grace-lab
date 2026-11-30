import { NextResponse } from "next/server";
import { isAuthorized } from "./internal-auth";

// Wraps every /api/internal/* handler: secret check first, then safe error handling.
export function withInternalAuth(handler: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    if (!isAuthorized(req.headers.get("authorization"), process.env.INTERNAL_API_SECRET)) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    try {
      return await handler(req);
    } catch (e) {
      console.error("internal route error", e);
      return NextResponse.json({ error: "server error" }, { status: 500 });
    }
  };
}
