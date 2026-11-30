import { createHash, timingSafeEqual } from "node:crypto";

const sha = (value: string) => createHash("sha256").update(value).digest();

// n8n calls the app with:  Authorization: Bearer <INTERNAL_API_SECRET>
// Fails closed: a missing or short secret means nothing is authorised.
export function isAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < 16) return false;
  if (!header) return false;
  const match = /^Bearer (.+)$/.exec(header);
  if (!match) return false;
  return timingSafeEqual(sha(match[1]), sha(secret));
}
